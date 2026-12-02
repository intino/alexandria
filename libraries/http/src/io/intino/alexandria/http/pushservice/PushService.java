package io.intino.alexandria.http.pushservice;

import java.util.*;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.function.Consumer;
import java.util.function.Function;

public abstract class PushService<S extends Session<C>, C extends Client> {
	private final Map<String, List<Consumer<String>>> messageListeners = new java.util.concurrent.ConcurrentHashMap<>();
	protected final Queue<Function<C, Boolean>> openConnectionListeners = new ConcurrentLinkedQueue<>();
	protected final Map<String, List<Consumer<C>>> closeConnectionListeners = new java.util.concurrent.ConcurrentHashMap<>();
	protected final Map<String, List<Consumer<C>>> closeScheduledConnectionListeners = new java.util.concurrent.ConcurrentHashMap<>();
	protected final SessionManager<S, C> sessionManager;
	static final long IdleSessionTimeout = java.time.Duration.ofHours(3).toMillis();
	private final Timer sessionCleanupTimer;
	private final java.util.function.LongSupplier clock;
	private final Map<String, PendingOpen<C>> pendingOpens = new HashMap<>();
	private static class PendingOpen<C> {
		String sessionId;
		long registeredAt;
		Function<C, Boolean> listener;
	}

	public PushService() {
		this(System::currentTimeMillis);
	}

	PushService(java.util.function.LongSupplier clock) {
		this.clock = clock;
		this.sessionManager = new SessionManager<>(clock);
		this.sessionCleanupTimer = new Timer("alexandria idle sessions", true);
		sessionCleanupTimer.schedule(new TimerTask() {
			@Override public void run() { expireIdleSessions(); }
		}, 60_000, 60_000);
	}

	public synchronized void expireIdleSessions() {
		Iterator<Map.Entry<String, PendingOpen<C>>> pending = pendingOpens.entrySet().iterator();
		while (pending.hasNext()) {
			Map.Entry<String, PendingOpen<C>> entry = pending.next();
			if (client(entry.getKey()) != null || clock.getAsLong() - entry.getValue().registeredAt < IdleSessionTimeout) continue;
			pending.remove();
			messageListeners.remove(entry.getKey());
			closeConnectionListeners.remove(entry.getKey());
			closeScheduledConnectionListeners.remove(entry.getKey());
		}
		for (S session : sessionManager.removeIdleSessions(IdleSessionTimeout)) {
			try { session.logout(); }
			catch (Throwable e) { System.getLogger(PushService.class.getName()).log(System.Logger.Level.ERROR, "Could not clean up expired session", e); }
		}
	}

	public void stopSessionCleanup() {
		sessionCleanupTimer.cancel();
	}

	public void onOpen(Function<C, Boolean> consumer) {
		openConnectionListeners.add(consumer);
	}

	public synchronized void onOpen(String sessionId, String clientId, Function<C, Boolean> consumer) {
		PendingOpen<C> pending = new PendingOpen<>();
		pending.sessionId = sessionId;
		pending.registeredAt = clock.getAsLong();
		pending.listener = consumer;
		pendingOpens.put(clientId, pending);
	}

	public Connection onMessage(String clientId, Consumer<String> consumer) {
		messageListeners.computeIfAbsent(clientId, id -> new java.util.concurrent.CopyOnWriteArrayList<>()).add(consumer);
		return () -> {
			synchronized (messageListeners) {
				if (!messageListeners.containsKey(clientId)) return;
				messageListeners.get(clientId).remove(consumer);
			}
		};
	}

	public ClosedConnection onClose(String clientId) {
		return consumer -> {
			closeConnectionListeners.computeIfAbsent(clientId, id -> new java.util.concurrent.CopyOnWriteArrayList<>()).add(consumer);
		};
	}

	public ClosedConnection onCloseScheduled(String clientId) {
		return consumer -> {
			closeScheduledConnectionListeners.computeIfAbsent(clientId, id -> new java.util.concurrent.CopyOnWriteArrayList<>()).add(consumer);
		};
	}

	public abstract S createSession(String id);

	public abstract C createClient(org.eclipse.jetty.websocket.api.Session session);

	public synchronized void onOpen(C client) {
		registerClient(client);
		sessionManager.linkToThread(client);
		try {
			PendingOpen<C> pending = pendingOpens.get(client.id());
			if (pending != null && pending.sessionId.equals(client.sessionId()) && pending.listener.apply(client)) pendingOpens.remove(client.id());
			List<Function<C, Boolean>> acceptListeners = new ArrayList<>();
			openConnectionListeners.forEach(listener -> {
				Boolean acceptClient = listener.apply(client);
				if (acceptClient) acceptListeners.add(listener);
			});
			acceptListeners.forEach(openConnectionListeners::remove);
		} finally {
			sessionManager.unlinkFromThread();
		}
	}

	public void onMessage(C client, String message) {
		List<Consumer<String>> listeners;
		synchronized (messageListeners) {
			messageListeners.putIfAbsent(client.id(), new ArrayList<>());
			listeners = new ArrayList<>(messageListeners.get(client.id()));
		}
		if (listeners.isEmpty()) return;
		listeners.forEach(listener -> listener.accept(message));
	}

	public void onClose(C client) {
		try {
			sessionManager.unRegister(client);
		} finally {
			synchronized (this) { pendingOpens.remove(client.id()); }
			messageListeners.remove(client.id());
			List<Consumer<C>> listeners = closeConnectionListeners.remove(client.id());
			if (listeners != null) listeners.forEach(listener -> listener.accept(client));
		}
	}

	public void onCloseScheduled(C client) {
		List<Consumer<C>> listeners = closeScheduledConnectionListeners.remove(client.id());
		if (listeners != null) listeners.forEach(listener -> listener.accept(client));
	}

	public void pushBroadcast(String message) {
		sessionManager.sessions().forEach((Consumer<Session>) session ->
				session.clients().forEach((Consumer<Client>) client -> client.send(message)));
	}

	public void pushToSession(S session, String message) {
		session.send(message);
	}

	public void pushToClient(C client, String message) {
		client.send(message);
	}

	public void linkToThread(C client) {
		sessionManager.linkToThread(client);
	}

	public void unlinkFromThread() {
		sessionManager.unlinkFromThread();
	}

	public void unRegister(C client) {
		sessionManager.unRegister(client);
	}

	public boolean existsSession(String id) {
		return sessionManager.existsSession(id);
	}

	public synchronized S session(String id) {
		registerSession(id);
		return sessionManager.session(id);
	}

	public C client(String id) {
		return sessionManager.client(id);
	}

	public C currentClient() {
		return sessionManager.currentClient();
	}

	private void registerSession(String sessionId) {
		if (sessionManager.session(sessionId) != null) return;
		sessionManager.register(createSession(sessionId));
	}

	private void registerClient(C client) {
		registerSession(client.sessionId());
		sessionManager.register(client);
	}

	public interface OpenConnectionListener<C extends Client> {
		void onOpen(C client);
	}

	public interface MessageListener {
		void onMessage(String message);
	}

	public interface ClosedConnection<C extends Client> {
		void execute(Consumer<C> client);
	}

	public interface Connection {
		void unRegister();
	}

}

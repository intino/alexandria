package io.intino.alexandria.http.pushservice;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

import static java.util.stream.Collectors.toList;

public class SessionManager<S extends Session<C>, C extends Client> implements ClientProvider<C> {
	private final Map<String, S> sessionMap = new ConcurrentHashMap<>();
	private final Map<String, C> clientMap = new ConcurrentHashMap<>();
	private final Map<Long, C> linkClientMap = new ConcurrentHashMap<>();
	private final Map<String, Long> lastActivity = new HashMap<>();
	private final LongSupplier clock;

	public SessionManager() { this(System::currentTimeMillis); }

	SessionManager(LongSupplier clock) { this.clock = clock; }

	public List<S> sessions() {
		return new ArrayList<>(sessionMap.values());
	}

	public synchronized S session(String id) {
		if (id == null) return null;
		if (sessionMap.containsKey(id)) lastActivity.put(id, clock.getAsLong());
		return sessionMap.getOrDefault(id, null);
	}

	public boolean existsSession(String id) {
		return id != null && sessionMap.containsKey(id);
	}

	public synchronized void register(S session) {
		session.clientProvider(this);
		sessionMap.putIfAbsent(session.id(), session);
		lastActivity.put(session.id(), clock.getAsLong());
	}

	public synchronized void unRegister(S session) {
		session.clients().forEach(this::unRegister);
		sessionMap.remove(session.id());
		lastActivity.remove(session.id());
	}

	@Override
	public List<C> clients(String sessionId) {
		return clientMap.values().stream().filter(c -> c.sessionId().equals(sessionId)).collect(toList());
	}

	public C client(String id) {
		return clientMap.get(id);
	}

	public C client() {
		return linkClientMap.get(Thread.currentThread().getId());
	}

	public C client(String sessionId, String id) {
		return session(sessionId).client(id);
	}

	public C currentClient() {
		return linkClientMap.get(Thread.currentThread().getId());
	}

	public synchronized void register(C client) {
		clientMap.put(client.id(), client);
		lastActivity.put(client.sessionId(), clock.getAsLong());
	}

	public synchronized void unRegister(C client) {
		try {
			client.destroy();
		} finally {
			if (clientMap.get(client.id()) == client) {
				clientMap.remove(client.id());
				if (sessionMap.containsKey(client.sessionId())) lastActivity.put(client.sessionId(), clock.getAsLong());
			}
			linkClientMap.values().removeIf(value -> value == client);
		}
	}

	public synchronized List<S> removeIdleSessions(long maxIdleMillis) {
		long now = clock.getAsLong();
		List<S> expired = new ArrayList<>();
		for (S session : sessions()) {
			if (!clients(session.id()).isEmpty()) continue;
			if (now - lastActivity.getOrDefault(session.id(), now) < maxIdleMillis) continue;
			unRegister(session);
			expired.add(session);
		}
		return expired;
	}

	public void linkToThread(C client) {
		long id = Thread.currentThread().getId();
		linkClientMap.put(id, client);
	}

	public void unlinkFromThread() {
		long id = Thread.currentThread().getId();
		linkClientMap.remove(id);
	}

}

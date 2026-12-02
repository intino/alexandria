package io.intino.alexandria.http.pushservice;

import io.intino.alexandria.http.server.AlexandriaHttpClient;
import io.intino.alexandria.logger.Logger;
import io.javalin.websocket.WsConfig;
import org.eclipse.jetty.io.EofException;
import org.eclipse.jetty.websocket.api.Session;

import java.time.Duration;
import java.util.*;

public class PushServiceHandler {
	private final PushService pushService;
	private final Map<String, List<AlexandriaHttpClient>> clientsMap = new HashMap<>();
	private final Map<String, Timer> closeTimersMap = new HashMap<>();
	private static final int CloseTimeout = 30_000;
	private static final int CloseGoingAway = 1001;
	private static final int CloseReadEOF = 1006;

	public PushServiceHandler(WsConfig socket, io.intino.alexandria.http.pushservice.PushService<?, ?> pushService) {
		this(pushService);
		init(socket);
	}

	PushServiceHandler(PushService<?, ?> pushService) { this.pushService = pushService; }

	public synchronized void onConnect(Session session) {
		Client client = client(session);
		if (client != null) {
			cancelClose(session);
			client(session).session(session);
		} else registerClient(session);
		pushService.onOpen(client(session));
	}

	public void onError(Session session, Throwable error) {
		if (error instanceof EofException) return;
		if (error.getMessage() != null) Logger.debug(error.getMessage());
		else Logger.debug(error.toString());
	}

	public synchronized void onClose(Session session, int statusCode, String reason) {
		AlexandriaHttpClient client = client(session);
		if (client == null || client.session() != session) return;
		String sessionId = AlexandriaHttpClient.sessionId(session);
		cancelClose(session);
		if (statusCode == CloseGoingAway) {
			//Logger.debug(String.format("WebSocket connection lost. Status code: %d. %s", statusCode, reason));
			doClose(sessionId, client(session));
			return;
		}
		doCloseDelayed(session, sessionId);
	}

	public void onMessage(Session session, String message) {
		Client client = client(session);
		if (client == null) {
			session.disconnect();
			return;
		}
		pushService.onMessage(client, message);
	}

	protected synchronized AlexandriaHttpClient client(Session session) {
		String sessionId = id(session);
		if (!clientsMap.containsKey(sessionId)) return null;
		String clientId = clientId(session);
		return clientsMap.get(sessionId).stream().filter(c -> c.id().equals(clientId)).findFirst().orElse(null);
	}

	protected AlexandriaHttpClient registerClient(Session session) {
		String sessionId = id(session);
		AlexandriaHttpClient client = (AlexandriaHttpClient) pushService.createClient(session);
		if (!clientsMap.containsKey(sessionId)) clientsMap.put(sessionId, new ArrayList<>());
		clientsMap.get(sessionId).add(client);
		return client;
	}

	private String id(Session session) {
		return AlexandriaHttpClient.sessionId(session);
	}

	private void cancelClose(Session session) {
		Timer timer = closeTimersMap.remove(closeKey(session));
		if (timer != null) timer.cancel();
	}

	private String closeKey(Session session) { return id(session) + "\u0000" + clientId(session); }

	private void doCloseDelayed(Session session, String sessionId) {
		AlexandriaHttpClient client = client(session);
		Timer timer = new Timer("Push service delayed close", true);
		closeTimersMap.put(closeKey(session), timer);
		timer.schedule(new TimerTask() {
			@Override
			public void run() {
				finishClose(session);
			}
		}, CloseTimeout);
		if (client != null) pushService.onCloseScheduled(client);
	}

	synchronized void finishClose(Session session) {
		AlexandriaHttpClient client = client(session);
		if (client == null || client.session() != session) return;
		doClose(id(session), client);
	}

	private void doClose(String sessionId, AlexandriaHttpClient client) {
		try {
			if (client != null) pushService.onClose(client);
		} finally {
			removeClientFromClientsMap(sessionId, client);
			if (client != null) cancelClose(client.session());
		}
	}

	private void removeClientFromClientsMap(String sessionId, AlexandriaHttpClient client) {
		if (!clientsMap.containsKey(sessionId)) return;
		List<AlexandriaHttpClient> clientList = clientsMap.get(sessionId);
		AlexandriaHttpClient savedClient = client != null ? clientList.stream().filter(c -> c.id().equals(client.id())).findFirst().orElse(null) : null;
		if (savedClient != null) clientsMap.get(sessionId).remove(savedClient);
		if (clientsMap.containsKey(sessionId) && clientsMap.get(sessionId).isEmpty()) clientsMap.remove(sessionId);
	}

	private void refreshSession(Session session) {
		AlexandriaHttpClient client = registerClient(session);
		client.session(session);
		pushService.linkToThread(client);
	}

	private String clientId(Session session) {
		Map<String, String> queryString = parseQueryString(session.getUpgradeRequest().getRequestURI().getQuery());
		return queryString.get("id");
	}

	private static Map<String, String> parseQueryString(String queryString) {
		if (queryString == null || queryString.isBlank()) return Collections.emptyMap();
		Map<String, String> result = new HashMap<>();
		for (String param : queryString.split("&")) {
			String[] split = param.split("=", 2);
			if (split.length == 0 || split[0].isBlank()) continue;
			result.put(split[0], split.length > 1 ? split[1] : "");
		}
		return result;
	}

	private static final int MaxTextMessageSize = 5 * 1024 * 1024; // 5 MB
	private static final int MaxIdleTimeout = 24 * 60 * 60 * 1000; // One day
	private void init(WsConfig socket) {
		socket.onConnect(context -> {
			context.session.setIdleTimeout(Duration.ofMillis(MaxIdleTimeout));
			context.session.setMaxTextMessageSize(MaxTextMessageSize);
			onConnect(context.session);
		});
		socket.onError(context -> onError(context.session, context.error()));
		socket.onClose(context -> onClose(context.session, context.status(), context.reason()));
		socket.onMessage(context -> onMessage(context.session, context.message()));
	}

}

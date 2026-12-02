package io.intino.alexandria.http.server;

import io.intino.alexandria.http.pushservice.Client;
import org.eclipse.jetty.websocket.api.Callback;
import org.eclipse.jetty.websocket.api.Session;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;

import static java.util.stream.Collectors.toMap;

public class AlexandriaHttpClient implements Client {
	private static final ScheduledThreadPoolExecutor QueueScheduler = queueScheduler();
	private volatile Session session;
	private final Map<String, String> queryString;
	private String language = null;
	private Integer timezoneOffset = null;
	private final List<String> messagesQueue = new ArrayList<>();
	private ScheduledFuture<?> queueTask;
	private boolean destroyed;

	public AlexandriaHttpClient(Session session) {
		this.session = session;
		this.queryString = parseQueryString(session.getUpgradeRequest().getRequestURI().getQuery());
		this.runQueueManager();
	}

	public Session session() {
		return session;
	}

	public AlexandriaHttpClient session(Session session) {
		this.session = session;
		return this;
	}

	public static String sessionId(Session session) {
		Map<String, String> queryString = parseQueryString(session.getUpgradeRequest().getRequestURI().getQuery());
		return queryString.get("currentSession");
	}

	@Override
	public String id() {
		return queryString.get("id");
	}

	@Override
	public String sessionId() {
		return sessionId(session);
	}

	@Override
	public String language() {
		return this.language != null ? this.language : queryString.get("language");
	}

	@Override
	public void language(String language) {
		this.language = language;
	}

	@Override
	public int timezoneOffset() {
		return this.timezoneOffset != null ? this.timezoneOffset : (queryString.containsKey("tzo") ? Integer.parseInt(queryString.get("tzo")) : 0);
	}

	public void timezoneOffset(int value) {
		this.timezoneOffset = value;
	}

	@Override
	public synchronized boolean send(String message) {
		if (destroyed || !session.isOpen()) return false;

		session.sendText(message, Callback.from(() -> {
			synchronized (AlexandriaHttpClient.this) {
				messagesQueue.remove(message);
			}
		}, throwable -> {
			synchronized (AlexandriaHttpClient.this) {
				if (!destroyed && !messagesQueue.contains(message)) messagesQueue.add(message);
			}
		}));

		return true;
	}

	@Override
	public synchronized void destroy() {
		destroyed = true;
		if (queueTask != null) queueTask.cancel(false);
		queueTask = null;
		messagesQueue.clear();
	}

	@Override
	public int hashCode() {
		return sessionId().hashCode();
	}

	@Override
	public boolean equals(Object obj) {
		return obj instanceof AlexandriaHttpClient && id().equals(((AlexandriaHttpClient) obj).id());
	}

	private static Map<String, String> parseQueryString(String queryString) {
		if (queryString == null || queryString.isBlank()) return Collections.emptyMap();
		return Stream.of(queryString.split("&"))
				.map(param -> param.split("="))
				.collect(toMap(p -> p[0], p -> p.length > 1 ? p[1] : "", (a, b) -> a));
	}

	private void runQueueManager() {
		queueTask = QueueScheduler.scheduleWithFixedDelay(this::retryQueuedMessages, 1000, 1000, TimeUnit.MILLISECONDS);
	}

	private synchronized void retryQueuedMessages() {
		if (destroyed) return;
		if (!session.isOpen()) {
			messagesQueue.clear();
			return;
		}
		for (String message : new ArrayList<>(messagesQueue)) {
			try {
				send(message);
			} catch (RuntimeException error) {
				System.getLogger(AlexandriaHttpClient.class.getName()).log(System.Logger.Level.ERROR, "Could not retry client message", error);
			}
		}
	}

	private static ScheduledThreadPoolExecutor queueScheduler() {
		AtomicInteger thread = new AtomicInteger();
		ScheduledThreadPoolExecutor executor = new ScheduledThreadPoolExecutor(2, task -> {
			Thread worker = new Thread(task, "alexandria client queues-" + thread.incrementAndGet());
			worker.setDaemon(true);
			return worker;
		});
		executor.setRemoveOnCancelPolicy(true);
		return executor;
	}
}

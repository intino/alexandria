package io.intino.alexandria.ui.services.push;

import io.intino.alexandria.Json;
import io.intino.alexandria.http.pushservice.Client;
import io.intino.alexandria.logger.Logger;
import io.intino.alexandria.ui.displays.requesters.DisplayPushRequester;
import org.eclipse.jetty.io.EofException;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiConsumer;
import java.util.function.Consumer;

public class PushService extends io.intino.alexandria.http.pushservice.PushService<UISession, UIClient<?>> {
	private final Map<String, DisplayPushRequester> requesterMap = new HashMap<>();
	private static final Map<String, Consumer<Long>> linkedListeners = new HashMap<>();
	private static final List<BiConsumer<UIClient<?>, UISession>> linkToThreadListeners = new ArrayList<>();
	private static final List<Consumer<Long>> unlinkFromThreadListeners = new ArrayList<>();

	@Override
	public UISession createSession(String id) {
		return new UISession(id);
	}

	@Override
	public UIClient<?> createClient(org.eclipse.jetty.websocket.api.Session session) {
		return new UIClient<>(session);
	}

	@Override
	public void linkToThread(UIClient client) {
		super.linkToThread(client);
		if (linkedListeners.containsKey(client.id())) linkedListeners.get(client.id()).accept(Thread.currentThread().getId());
		linkToThreadListeners.forEach(l -> l.accept(client, sessionManager.session(client.sessionId())));
	}

	public void onLinkToThread(BiConsumer<UIClient<?>, UISession> listener) {
		linkToThreadListeners.add(listener);
	}

	@Override
	public void unlinkFromThread() {
		super.unlinkFromThread();
		unlinkFromThreadListeners.forEach(l -> l.accept(Thread.currentThread().getId()));
	}

	public void onUnlinkFromThread(Consumer<Long> listener) {
		unlinkFromThreadListeners.add(listener);
	}

	@Override
	public void onMessage(UIClient client, String content) {
		UIMessage message = Json.fromString(decode(content), UIMessage.class);
		String requester = message.sender();
		String operation = message.operation();

		if (operation != null && operation.equals("ping")) return;
		if (operation != null && operation.equals("ready") && "displayrouter".equals(message.sender())) {
			if (client != null) client.ready();
			return;
		}

		if (requester == null) {
			super.onMessage(client, content);
			return;
		}
		if (!requesterMap.containsKey(requester)) return;

		try {
			linkToThread(client);
			requesterMap.get(requester).execute(client, message);
		}
		catch (Throwable e) {
			if (e instanceof EofException) Logger.debug(e.getMessage());
			else Logger.error(e);
		}
		finally {
			unlinkFromThread();
		}
	}

	@Override
	public void onClose(UIClient client) {
		try {
			super.onClose(client);
		} finally {
			linkedListeners.remove(client.id());
		}
	}

	public void onLinkedToThread(Client client, Consumer<Long> listener) {
		linkedListeners.put(client.id(), listener);
	}

	public PushService register(String type, DisplayPushRequester requester) {
		requesterMap.put(type, requester);
		return this;
	}

	private static String decode(String object) {
		try {
			return URLDecoder.decode(object, StandardCharsets.UTF_8);
		} catch (IllegalArgumentException ex) {
			return object;
		}
	}

}

package io.intino.alexandria.ui;

import io.intino.alexandria.ui.services.push.UIClient;
import org.eclipse.jetty.websocket.api.Session;
import java.lang.reflect.Proxy;
import java.net.URI;
import java.util.concurrent.ScheduledFuture;

public class UIClientCleanupTest {
    public static void main(String[] args) throws Exception {
        Session socket = (Session) Proxy.newProxyInstance(Session.class.getClassLoader(), new Class[]{Session.class}, (proxy, method, values) -> {
            if (method.getName().equals("getUpgradeRequest"))
                return Proxy.newProxyInstance(method.getReturnType().getClassLoader(), new Class[]{method.getReturnType()}, (p, m, v) -> {
                    if (m.getName().equals("getRequestURI")) return URI.create("ws://test?id=client&currentSession=session");
                    return null;
                });
            if (method.getName().equals("isOpen")) return false;
            return null;
        });
        UIClient client = new UIClient(socket);
        try {
            client.soul(new Soul(null, null) {
                public void personify() {}
                @Override public void destroy() { throw new IllegalStateException("Expected custom Soul failure"); }
            });
            client.cookies(new java.util.HashMap<>());
            client.send("queued");
            try { client.destroy(); throw new AssertionError("Expected failure"); }
            catch (IllegalStateException expected) { }
            assert client.soul() == null;
            for (String name : new String[]{"cookies", "pendingMessages"}) {
                java.lang.reflect.Field field = UIClient.class.getDeclaredField(name);
                field.setAccessible(true);
                Object value = field.get(client);
                assert value == null || ((java.util.List)value).isEmpty();
            }
            java.lang.reflect.Field field = client.getClass().getSuperclass().getDeclaredField("queueTask");
            field.setAccessible(true);
            ScheduledFuture<?> task = (ScheduledFuture<?>) field.get(client);
            assert task == null || task.isCancelled();
        } finally { client.destroy(); }
        System.out.println("OK: failed custom Soul still releases client references, pending messages and timer");
    }
}

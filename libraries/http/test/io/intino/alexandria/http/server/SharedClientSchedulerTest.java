package io.intino.alexandria.http.server;

import org.eclipse.jetty.websocket.api.Callback;
import org.eclipse.jetty.websocket.api.Session;
import java.lang.reflect.Field;
import java.lang.reflect.Proxy;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ScheduledThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/** Standalone regression test; run with assertions enabled (-ea). */
public class SharedClientSchedulerTest {
    static class Socket {
        volatile Callback lastCallback;
        final AtomicInteger sends = new AtomicInteger();
        final CountDownLatch retried = new CountDownLatch(1);
        volatile boolean throwOnRetry;
        Session session(String id) {
            return (Session) Proxy.newProxyInstance(Session.class.getClassLoader(), new Class[]{Session.class}, (proxy, method, args) -> {
                if (method.getName().equals("getUpgradeRequest")) return Proxy.newProxyInstance(method.getReturnType().getClassLoader(), new Class[]{method.getReturnType()}, (p, m, v) -> m.getName().equals("getRequestURI") ? URI.create("ws://test?id=" + id + "&currentSession=" + id) : null);
                if (method.getName().equals("isOpen")) return true;
                if (method.getName().equals("sendText")) {
                    int count = sends.incrementAndGet();
                    if (count > 1 && throwOnRetry) throw new IllegalStateException("Expected retry failure");
                    lastCallback = (Callback) args[1];
                    if (count > 1) {
                        lastCallback.succeed();
                        retried.countDown();
                    }
                }
                return null;
            });
        }
    }
    static ScheduledThreadPoolExecutor scheduler() throws Exception {
        Field field = AlexandriaHttpClient.class.getDeclaredField("QueueScheduler");
        field.setAccessible(true);
        return (ScheduledThreadPoolExecutor) field.get(null);
    }
    static int queued(AlexandriaHttpClient client) throws Exception {
        Field field = AlexandriaHttpClient.class.getDeclaredField("messagesQueue");
        field.setAccessible(true);
        return ((List<?>) field.get(client)).size();
    }
    static void awaitEmptyScheduler() throws Exception {
        // A running periodic task may finish re-enqueuing concurrently with cancellation.
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(2);
        while (!scheduler().getQueue().isEmpty() && System.nanoTime() < deadline) Thread.sleep(10);
        assert scheduler().getQueue().isEmpty() : "Scheduled tasks retained after cancellation: " + scheduler().getQueue();
    }
    public static void main(String[] args) throws Exception {
        List<AlexandriaHttpClient> clients = new ArrayList<>();
        try {
            for (int i = 0; i < 1000; i++) clients.add(new AlexandriaHttpClient(new Socket().session("client-" + i)));
            assert scheduler().getPoolSize() <= 2;
            assert scheduler().getQueue().size() == 1000;
            long workers = Thread.getAllStackTraces().keySet().stream().filter(t -> t.getName().startsWith("alexandria client queues-")).count();
            assert workers <= 2 : workers;
            for (AlexandriaHttpClient client : clients) client.destroy();
            assert scheduler().getQueue().isEmpty();
            System.out.println("OK: 1000 clients use at most two scheduler threads; destroy removes all scheduled tasks");

            Socket socket = new Socket();
            AlexandriaHttpClient client = new AlexandriaHttpClient(socket.session("late"));
            clients.add(client);
            client.send("message");
            Callback delayed = socket.lastCallback;
            client.destroy();
            delayed.fail(new IllegalStateException("late failure"));
            assert queued(client) == 0;
            assert !client.send("after destroy");

            Socket broken = new Socket(), healthy = new Socket();
            AlexandriaHttpClient first = new AlexandriaHttpClient(broken.session("broken"));
            AlexandriaHttpClient second = new AlexandriaHttpClient(healthy.session("healthy"));
            clients.add(first); clients.add(second);
            first.send("retry broken"); second.send("retry healthy");
            broken.throwOnRetry = true;
            broken.lastCallback.fail(new IllegalStateException("queue"));
            healthy.lastCallback.fail(new IllegalStateException("queue"));
            assert healthy.retried.await(5, TimeUnit.SECONDS);
            assert queued(second) == 0;
            first.destroy(); second.destroy();
            awaitEmptyScheduler();
            System.out.println("OK: delayed callbacks cannot repopulate destroyed clients; one failed client does not block another retry");
        } finally {
            for (AlexandriaHttpClient client : clients) client.destroy();
        }
    }
}

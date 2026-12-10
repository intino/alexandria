package io.intino.alexandria.http.pushservice;

import java.util.List;

/** Standalone regression test: run with assertions enabled (-ea). */
public class ServerCleanupTest {
    public static void main(String[] args) {
        SessionManager<TestSession, TestClient> manager = new SessionManager<>();
        TestSession session = new TestSession();
        manager.register(session);
        for (int i = 0; i < 100; i++) {
            TestClient client = new TestClient("client-" + i, false);
            manager.register(client);
            manager.linkToThread(client);
            manager.unRegister(client);
            assert manager.currentClient() == null;
            assert manager.client(client.id()) == null;
            assert session.clients().isEmpty();
            assert client.destroyed;
        }
        TestClient broken = new TestClient("broken", true);
        manager.register(broken);
        manager.linkToThread(broken);
        try { manager.unRegister(broken); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        assert manager.currentClient() == null;
        assert manager.client(broken.id()) == null;

        TestClient old = new TestClient("reconnected", false);
        TestClient replacement = new TestClient("reconnected", false);
        manager.register(old);
        manager.register(replacement);
        manager.unRegister(old);
        assert manager.client("reconnected") == replacement;
        manager.unRegister(session);
        assert manager.session(session.id()) == null;
        assert replacement.destroyed;
        checkPushCleanup();
        checkSessionExpiry();
        checkLogoutCleanup();
        checkPendingOpens();
        System.out.println("OK: repeated close, failed destroy, thread references and reconnect replacement");
    }

    private static void checkPendingOpens() {
        java.util.concurrent.atomic.AtomicLong clock = new java.util.concurrent.atomic.AtomicLong();
        TestPush push = new TestPush(clock::get);
        try {
            push.session("session");
            for (int i = 0; i < 100; i++) {
                String id = "never-connected-" + i;
                push.onOpen("session", id, client -> {throw new AssertionError("Expired callback invoked");});
                push.onClose(id).execute(client -> {});
                push.onCloseScheduled(id).execute(client -> {});
                push.onMessage(id, message -> {});
            }
            clock.set(PushService.IdleSessionTimeout - 1);
            push.expireIdleSessions();
            assert push.closeConnectionListeners.size() == 100;
            clock.incrementAndGet();
            push.expireIdleSessions();
            assert push.closeConnectionListeners.isEmpty();
            assert push.closeScheduledConnectionListeners.isEmpty();
            for (String name : new String[]{"pendingOpens", "messageListeners"}) {
                java.lang.reflect.Field field = PushService.class.getDeclaredField(name);
                field.setAccessible(true);
                assert ((java.util.Map) field.get(push)).isEmpty();
            }
            assert !push.existsSession("session");
            int[] accepted = {0};
            push.onOpen("session", "connected", client -> {accepted[0]++; return true;});
            TestClient client = new TestClient("connected", false);
            push.onOpen(client);
            clock.addAndGet(2 * PushService.IdleSessionTimeout);
            push.expireIdleSessions();
            assert accepted[0] == 1;
            assert push.client("connected") == client;
            push.onClose(client);
        } catch (ReflectiveOperationException error) {throw new AssertionError(error);}
        finally {push.stopSessionCleanup();}
        System.out.println("OK: callbacks for 100 never-connected pages expire at 3h; connected clients survive");
    }

    private static void checkPushCleanup() {
        TestPush push = new TestPush();
        TestClient client = new TestClient("push-client", false);
        push.onOpen(c -> { throw new IllegalStateException("open failure"); });
        try { push.onOpen(client); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        assert push.currentClient() == null;
        push.onClose(client.id()).execute(c -> { throw new IllegalStateException("close failure"); });
        try { push.onClose(client); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        assert push.closeConnectionListeners.isEmpty();
        assert push.client(client.id()) == null;
        push.onCloseScheduled(client.id()).execute(c -> { throw new IllegalStateException("scheduled failure"); });
        try { push.onCloseScheduled(client); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        assert push.closeScheduledConnectionListeners.isEmpty();
        push.stopSessionCleanup();
    }

    private static void checkSessionExpiry() {
        java.util.concurrent.atomic.AtomicLong clock = new java.util.concurrent.atomic.AtomicLong();
        TestPush push = new TestPush(clock::get);
        try {
            TestSession session = push.session("session");
            clock.set(PushService.IdleSessionTimeout - 1);
            push.expireIdleSessions();
            assert push.existsSession("session");
            clock.incrementAndGet();
            push.expireIdleSessions();
            assert !push.existsSession("session");
            assert session.logouts == 1;
            push.expireIdleSessions();
            assert session.logouts == 1;

            session = push.session("session");
            clock.addAndGet(PushService.IdleSessionTimeout - 1);
            assert push.session("session") == session; // HTTP activity resets the deadline.
            clock.incrementAndGet();
            push.expireIdleSessions();
            assert push.existsSession("session");

            TestClient first = new TestClient("tab-one", false);
            TestClient second = new TestClient("tab-two", false);
            push.onOpen(first);
            push.onOpen(second);
            clock.addAndGet(3 * PushService.IdleSessionTimeout);
            push.expireIdleSessions();
            assert push.existsSession("session");
            push.onClose(first);
            clock.addAndGet(2 * PushService.IdleSessionTimeout);
            push.expireIdleSessions();
            assert push.existsSession("session"); // One connected tab is sufficient.
            push.onClose(second);
            clock.addAndGet(PushService.IdleSessionTimeout - 1);
            push.expireIdleSessions();
            assert push.existsSession("session");
            clock.incrementAndGet();
            push.expireIdleSessions();
            assert !push.existsSession("session");
            assert session.logouts == 1;
        } finally { push.stopSessionCleanup(); }
        System.out.println("OK: 3h threshold, HTTP activity, connected tabs and last disconnect");
    }

    private static void checkLogoutCleanup() {
        io.intino.alexandria.http.server.AlexandriaHttpSession<TestClient> session =
            new io.intino.alexandria.http.server.AlexandriaHttpSession<>("logout");
        int[] cleanups = {0};
        session.onLogoutCleanup(() -> cleanups[0]++);
        session.whenLogout(ignored -> {});
        session.whenLogout(ignored -> { throw new IllegalStateException("hook failure"); });
        try { session.logout(); throw new AssertionError("Expected failure"); }
        catch (IllegalStateException expected) { }
        assert cleanups[0] == 1;
        session.whenLogout(ignored -> {});
        session.logout();
        assert cleanups[0] == 1;
        System.out.println("OK: resource cleanup survives overwritten and failed logout hooks");
    }

    private static class TestPush extends PushService<TestSession, TestClient> {
        TestPush() { super(); }
        TestPush(java.util.function.LongSupplier clock) { super(clock); }
        public TestSession createSession(String id) { return new TestSession(); }
        public TestClient createClient(org.eclipse.jetty.websocket.api.Session session) { return null; }
    }

    private static class TestSession implements Session<TestClient> {
        int logouts;
        private ClientProvider<TestClient> provider;
        public String id() { return "session"; }
        public List<TestClient> clients() { return provider.clients(id()); }
        public TestClient client(String id) { return provider.client(id); }
        public TestClient client() { return provider.client(); }
        public void clientProvider(ClientProvider<TestClient> value) { provider = value; }
        public void send(String value) { }
        public String login(String url) { return null; }
        public void logout() { logouts++; }
    }

    private static class TestClient implements Client {
        private final String id;
        private final boolean fail;
        private boolean destroyed;
        TestClient(String id, boolean fail) { this.id = id; this.fail = fail; }
        public String id() { return id; }
        @Override public boolean equals(Object other) { return other instanceof TestClient && id.equals(((TestClient) other).id); }
        @Override public int hashCode() { return id.hashCode(); }
        public String sessionId() { return "session"; }
        public String language() { return "es"; }
        public int timezoneOffset() { return 0; }
        public void language(String value) { }
        public boolean send(String value) { return true; }
        public void destroy() {
            destroyed = true;
            if (fail) throw new IllegalStateException("test failure");
        }
    }
}

package io.intino.alexandria.ui.server.resources;

import io.intino.alexandria.ui.server.AuthenticateCallbackAction;
import io.intino.alexandria.ui.services.AuthService.Authentication;
import io.intino.alexandria.ui.services.auth.Token;
import io.intino.alexandria.ui.services.auth.Verifier;
import io.intino.alexandria.ui.services.push.UISession;
import io.intino.alexandria.ui.services.push.User;
import org.junit.Test;

import java.net.URL;

import static org.junit.Assert.*;

public class FederatedLogoutTest {
    @Test
    public void clearsSessionAndAuthenticationAndRedirectsOnce() {
        TestResource resource = new TestResource();
        AuthenticateCallbackAction action = action();
        Authentication authentication = new TestAuthentication();
        Resource.authenticationIdMap.put(action.session.id(), "auth");
        Resource.authenticationMap.put("auth", authentication);
        try {
            resource.logoutFederatedSession(action, Token.build("current"));
            resource.logoutFederatedSession(action, Token.build("current"));
            assertNull(action.session.user());
            assertNull(action.session.token());
            assertFalse(Resource.authenticationIdMap.containsKey(action.session.id()));
            assertFalse(Resource.authenticationMap.containsKey("auth"));
            // Local notification handling must not call the remote invalidate operation.
            assertNotNull(authentication.accessToken());
            assertEquals(1, resource.redirects);
        } finally {
            Resource.authenticationIdMap.remove(action.session.id());
            Resource.authenticationMap.remove("auth");
        }
    }

    @Test
    public void ignoresLogoutFromPreviousAuthentication() {
        TestResource resource = new TestResource();
        AuthenticateCallbackAction action = action();
        resource.logoutFederatedSession(action, Token.build("previous"));
        assertNotNull(action.session.user());
        assertEquals("current", action.session.token().id());
        assertEquals(0, resource.redirects);
    }

    @Test
    public void clearsSessionEvenWhenLogoutHookFails() {
        UISession session = new UISession("failed-hook");
        session.user(new User());
        session.token(Token.build("current"));
        session.whenLogout(ignored -> { throw new IllegalStateException("Failed hook"); });
        try {
            session.logout();
            fail("Expected hook failure");
        } catch (IllegalStateException expected) {
            assertNull(session.user());
            assertNull(session.token());
        }
    }

    private AuthenticateCallbackAction action() {
        AuthenticateCallbackAction action = new AuthenticateCallbackAction();
        action.session = new UISession("federated-logout-test");
        action.session.user(new User());
        action.session.token(Token.build("current"));
        return action;
    }

    private static class TestResource extends AuthenticateCallbackResource {
        int redirects;
        TestResource() { super(null, null); }
        @Override void redirectLoggedOutSession(UISession session) { redirects++; }
    }

    private static class TestAuthentication implements Authentication {
        private Token token = Token.build("current");
        public Token requestToken() { return null; }
        public URL authenticationUrl(Token request) { return null; }
        public Token accessToken() { return token; }
        public Token accessToken(Verifier verifier) { return token; }
        public void invalidate() { token = null; }
        public Version version() { return Version.OAuth2; }
    }
}

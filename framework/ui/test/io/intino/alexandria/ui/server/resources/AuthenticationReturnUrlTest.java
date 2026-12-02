package io.intino.alexandria.ui.server.resources;

import io.intino.alexandria.ui.server.AlexandriaUiManager;
import io.intino.alexandria.ui.services.push.UISession;
import org.junit.Test;
import static org.junit.Assert.*;

public class AuthenticationReturnUrlTest {
    @Test
    public void rejectsStoredAuthenticationCallbacksAndRetryUrls() {
        UISession session = new UISession("callback-test");
        for (String path : new String[]{"authenticate-callback?code=old", "authenticate-callback-failure?retry=true", "authenticate-callback-error", "authenticate-callback/"}) {
            String url = "https://app.example/demo/" + path;
            assertTrue(AlexandriaUiManager.isAuthenticationCallback(url));
            session.browser().add("callback", url);
            assertEquals("https://app.example/demo/", AuthenticateCallbackResource.consumeCallbackUrl(session, "https://app.example/demo/"));
            assertNull(session.browser().preference("callback"));
        }
    }

    @Test
    public void consumesApplicationDestinationOnce() {
        UISession session = new UISession("callback-test");
        String destination = "https://app.example/demo/documents?view=mine";
        session.browser().add("callback", destination);
        assertFalse(AlexandriaUiManager.isAuthenticationCallback(destination));
        assertEquals(destination, AuthenticateCallbackResource.consumeCallbackUrl(session, "https://app.example/demo/"));
        assertEquals("https://app.example/demo/", AuthenticateCallbackResource.consumeCallbackUrl(session, "https://app.example/demo/"));
    }
}

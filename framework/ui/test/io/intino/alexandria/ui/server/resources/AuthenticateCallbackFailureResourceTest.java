package io.intino.alexandria.ui.server.resources;

import io.intino.alexandria.ui.AlexandriaUiServer;
import org.junit.Test;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import static org.junit.Assert.*;

public class AuthenticateCallbackFailureResourceTest {
    @Test
    public void pageRespectsApplicationBasePath() {
        String page = AuthenticateCallbackFailureResource.page("https://app.example/demo/");
        assertTrue(page.contains("href=\"https://app.example/demo/\""));
        assertTrue(page.contains("href=\"https://app.example/demo/authenticate-callback-failure?retry=true\""));
        assertFalse(page.contains("/login"));
        assertFalse(page.contains("<script"));
        assertFalse(page.contains("http-equiv"));
    }

    @Test
    public void pageEscapesAttributeValues() {
        String page = AuthenticateCallbackFailureResource.page("https://app.example/\"<test>&");
        assertFalse(page.contains("<test>"));
        assertTrue(page.contains("&quot;&lt;test&gt;&amp;"));
    }

    @Test
    public void frameworkServesFailurePageWithoutInterferingWithLogin() throws Exception {
        AlexandriaUiServer server = new AlexandriaUiServer(0, null) {
            { webDirectories.clear(); }
        };
        server.route("/login").get(manager -> manager.write("application login"));
        try {
            server.start();
            server.start();
            String base = "http://127.0.0.1:" + server.service().port();
            for (String path : new String[]{"/authenticate-callback-failure", "/authenticate-callback-failure/"}) {
                HttpURLConnection connection = (HttpURLConnection) new URL(base + path).openConnection();
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(5000);
                try {
                    assertEquals(200, connection.getResponseCode());
                    assertNull(connection.getHeaderField("Location"));
                    assertTrue(connection.getHeaderField("Content-Security-Policy").contains("default-src 'none'"));
                    try (java.io.InputStream input = connection.getInputStream()) {
                        String page = new String(input.readAllBytes(), StandardCharsets.UTF_8);
                        assertTrue(page.contains("Reintentar"));
                        assertTrue(page.contains("Volver al inicio"));
                    }
                } finally {
                    connection.disconnect();
                }
            }
            try (java.io.InputStream input = new URL(base + "/login").openStream()) {
                assertEquals("application login", new String(input.readAllBytes(), StandardCharsets.UTF_8));
            }
        } finally {
            server.stop();
        }
    }
}

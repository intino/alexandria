package io.intino.alexandria.ui.server.resources;

import io.intino.alexandria.ui.AlexandriaUiServer;
import org.junit.Test;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import static org.junit.Assert.*;

public class AuthenticateCallbackFailureResourceTest {
    @Test
    public void spanishMessagesAreImpersonal() {
        String page = AuthenticateCallbackFailureResource.page("https://app.example/", "es-ES");
        assertTrue(page.contains("No se ha podido iniciar sesi\u00f3n"));
        assertTrue(page.contains("No se ha podido completar la conexi\u00f3n"));
        assertTrue(page.contains("Se puede reintentar dentro de unos minutos."));
        assertFalse(page.contains("No hemos"));
    }

    @Test
    public void englishMessagesAndActionsAreTranslated() {
        String page = AuthenticateCallbackFailureResource.page("https://app.example/", "en-GB,en;q=0.9,es;q=0.8");
        assertTrue(page.contains("<html lang=\"en\">"));
        assertTrue(page.contains("Unable to sign in"));
        assertTrue(page.contains("The connection to the sign-in system could not be completed."));
        assertTrue(page.contains(">Back to home</a>"));
        assertTrue(page.contains(">Retry</a>"));
        assertTrue(page.contains("?retry=true&amp;language=en"));
        assertFalse(page.contains("No se ha podido"));
    }

    @Test
    public void missingLanguageDefaultsToSpanish() {
        for (String language : new String[]{null, ""}) {
            String page = AuthenticateCallbackFailureResource.page("https://app.example/", language);
            assertTrue(page.contains("<html lang=\"es\">"));
            assertTrue(page.contains("No se ha podido completar"));
            assertFalse(page.contains("<script>"));
        }
    }

    @Test
    public void unsupportedLanguagesUseEnglishSourceMessages() {
        for (String language : new String[]{"fr-FR", "<script>"}) {
            String page = AuthenticateCallbackFailureResource.page("https://app.example/", language);
            assertTrue(page.contains("<html lang=\"en\">"));
            assertTrue(page.contains("Unable to sign in"));
            assertFalse(page.contains("<script>"));
        }
    }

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

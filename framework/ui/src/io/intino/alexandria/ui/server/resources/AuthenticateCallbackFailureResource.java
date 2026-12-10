package io.intino.alexandria.ui.server.resources;

import io.intino.alexandria.I18n;
import io.intino.alexandria.exceptions.AlexandriaException;
import io.intino.alexandria.ui.server.AlexandriaUiManager;
import io.intino.alexandria.ui.services.AuthService;

import java.util.Locale;

public class AuthenticateCallbackFailureResource extends Resource {

    public AuthenticateCallbackFailureResource(AlexandriaUiManager manager) {
        super(manager, null);
    }

    @Override
    public void execute() throws AlexandriaException {
        if ("true".equals(manager.fromQuery("retry")) && authService() != null) {
            super.execute();
            authenticate();
            return;
        }
        manager.writeHeader("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
        manager.writeHeader("Referrer-Policy", "no-referrer");
        String language = manager.fromQuery("language");
        if (language == null || language.isBlank()) language = manager.fromHeader("Accept-Language");
        manager.write(page(manager.baseUrl(), language));
    }

    static String page(String baseUrl) {
        return page(baseUrl, "es");
    }

    static String page(String baseUrl, String language) {
        String selectedLanguage = language == null || language.isBlank() ? "es"
                : Locale.forLanguageTag(language.split(",", 2)[0].split(";", 2)[0].trim()).getLanguage();
        if (!"es".equals(selectedLanguage)) selectedLanguage = "en";
        String title = escape(I18n.translate("Unable to sign in", selectedLanguage));
        String message = escape(I18n.translate("The connection to the sign-in system could not be completed. Another attempt can be made in a few minutes.", selectedLanguage));
        String homeLabel = escape(I18n.translate("Back to home", selectedLanguage));
        String retryLabel = escape(I18n.translate("Retry", selectedLanguage));
        String base = baseUrl.replaceAll("/+$", "");
        String home = escape(base + "/");
        String retry = escape(base + AuthService.AuthenticationFailurePath + "?retry=true" + ("en".equals(selectedLanguage) ? "&language=en" : ""));
        return "<!doctype html><html lang=\"" + selectedLanguage + "\"><head><meta charset=\"utf-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
                + "<title>" + title + "</title><style>"
                + ":root{color-scheme:light dark;--bg:#f4f7fb;--panel:#fff;--text:#25364b;--muted:#60748d;--border:#dce5ef;--footer:#f8fafc;--accent:#1468ab}"
                + "*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;"
                + "font-family:'Trebuchet MS',sans-serif;color:var(--text);background:radial-gradient(ellipse at top,var(--panel),var(--bg))}"
                + "main{width:100%;max-width:560px;border:1px solid var(--border);border-radius:22px;overflow:hidden;background:var(--panel)}"
                + "header{padding:28px 28px 22px;border-bottom:1px solid var(--border)}h1{font-size:24px;line-height:1.3;margin:0}"
                + "section{padding:24px 28px;color:var(--muted);line-height:1.6}p{margin:0}"
                + "footer{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:12px;padding:20px 28px;border-top:1px solid var(--border);background:var(--footer)}"
                + "a{display:inline-block;padding:10px 16px;border:1px solid var(--border);border-radius:12px;text-decoration:none;color:var(--accent)}"
                + "a:last-child{background:var(--accent);border-color:var(--accent);color:#fff}a:hover{filter:brightness(.92)}"
                + "a:focus-visible{outline:3px solid var(--accent);outline-offset:3px}"
                + "@media(prefers-color-scheme:dark){:root{--bg:#0e1724;--panel:#172334;--text:#e5edf7;--muted:#b3c2d5;--border:#425570;--footer:#121d2c;--accent:#327bb7}}"
                + "@media(max-width:400px){header,section,footer{padding:20px}footer a{width:100%;text-align:center}}"
                + "</style></head><body><main aria-labelledby=\"failure-title\"><header>"
                + "<h1 id=\"failure-title\">" + title + "</h1></header><section>"
                + "<p>" + message + "</p>"
                + "</section><footer><a href=\"" + home + "\">" + homeLabel + "</a><a href=\"" + retry + "\">" + retryLabel + "</a>"
                + "</footer></main></body></html>";
    }

    private static String escape(String value) {
        return value.replace("&", "&amp;").replace("\"", "&quot;").replace("'", "&#39;").replace("<", "&lt;").replace(">", "&gt;");
    }
}

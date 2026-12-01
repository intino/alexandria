package io.intino.alexandria.ui.server.resources;

import io.intino.alexandria.exceptions.AlexandriaException;
import io.intino.alexandria.logger.Logger;
import io.intino.alexandria.ui.displays.notifiers.DisplayNotifierProvider;
import io.intino.alexandria.ui.server.AlexandriaUiManager;
import io.intino.alexandria.ui.server.AuthenticateCallbackAction;
import io.intino.alexandria.ui.services.AuthService;
import io.intino.alexandria.ui.services.AuthService.Authentication;
import io.intino.alexandria.ui.services.auth.Token;
import io.intino.alexandria.ui.services.auth.UserInfo;
import io.intino.alexandria.ui.services.auth.Verifier;
import io.intino.alexandria.ui.services.auth.exceptions.CouldNotObtainAccessToken;
import io.intino.alexandria.ui.services.auth.exceptions.CouldNotObtainInfo;

import java.util.Optional;

public class AuthenticateCallbackResource extends Resource {

    public AuthenticateCallbackResource(AlexandriaUiManager manager, DisplayNotifierProvider notifierProvider) {
        super(manager, notifierProvider);
    }

    @Override
    public void execute() throws AlexandriaException {
        super.execute();

        AuthenticateCallbackAction action = new AuthenticateCallbackAction();
        action.session = manager.currentSession();

        try {
            verifyAccessToken();
            listenForLogOut(action);

            UserInfo info = userInfo();
            if (info == null) throw new CouldNotObtainAccessToken(new IllegalStateException("Authentication returned no user"));
            action.whenLoggedIn(userOf(info));

            manager.writeHeader("authId", requestAuthId());
            manager.redirect(callbackUrl(action));
        } catch (CouldNotObtainAccessToken ignored) {
            removeAuthentication(manager.currentSession().id());
            manager.currentSession().token(null);
            manager.currentSession().user(null);
            String errorUrl = authService() != null ? authService().authenticationErrorUrl(manager.baseUrl()) : null;
            manager.redirect(errorUrl != null ? errorUrl : home());
        }
    }

    private String callbackUrl(AuthenticateCallbackAction action) {
        String callback = action.session.browser().preference("callback");
        if (callback == null || callback.isEmpty()) callback = manager.baseUrl() + manager.userHomePath();
        return callback;
    }

    private void verifyAccessToken() throws CouldNotObtainAccessToken {
        Optional<Authentication> authentication = authenticationOf(manager.currentSession(), requestAuthId());

        if (!authentication.isPresent())
            throw new CouldNotObtainAccessToken(new IllegalStateException("Authentication session not found"));

        String oauthVerifier = manager.fromQuery("oauth_verifier");
        if (oauthVerifier == null) oauthVerifier = manager.fromQuery("code");
        if (oauthVerifier == null) oauthVerifier = manager.fromQuery("ticket");
        Token accessToken = authentication.get().accessToken(Verifier.build(oauthVerifier));
        if (accessToken == null) throw new CouldNotObtainAccessToken(new IllegalStateException("Missing access token"));
        manager.currentSession().token(accessToken);
    }

    private void listenForLogOut(AuthenticateCallbackAction action) {
        try {
            Token accessToken = accessToken();
            if (accessToken == null) return;
            authService().addPushListener(accessToken, pushListener(action));
        } catch (CouldNotObtainInfo error) {
            error.printStackTrace();
        }
    }

    @Override
    protected Token accessToken() {
        Authentication authentication = authentication().orElse(null);
        return authentication != null ? authentication.accessToken() : null;
    }

    private AuthService.FederationNotificationListener pushListener(AuthenticateCallbackAction action) {
        return new AuthService.FederationNotificationListener() {
            @Override
            public void userLoggedOut(UserInfo userInfo) {
                action.whenLoggedOut(userOf(userInfo));
            }

            @Override
            public void userAdded(UserInfo userInfo) {
            }
        };
    }

    private UserInfo userInfo() {
        try {
            Token accessToken = accessToken();
            return accessToken != null ? authService().me(accessToken) : null;
        } catch (CouldNotObtainInfo error) {
            Logger.debug(error.getMessage());
            return null;
        }
    }

}

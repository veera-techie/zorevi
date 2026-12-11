package com.zorevi.auth.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;

class GoogleOAuthConfigurationTest {
    @Test
    void googleRegistrationHasTheJwkSetUriNeededToValidateIdTokens() {
        ClientRegistrationRepository registrations = new GoogleOAuthConfiguration()
                .clientRegistrationRepository("test-client", "test-secret", "http://localhost:8080");

        ClientRegistration google = registrations.findByRegistrationId("google");

        assertEquals("https://www.googleapis.com/oauth2/v3/certs",
                google.getProviderDetails().getJwkSetUri());
    }

    @Test
    void authorizationRequestPromptsGoogleToShowTheAccountChooser() {
        GoogleOAuthConfiguration configuration = new GoogleOAuthConfiguration();
        ClientRegistrationRepository registrations = configuration
                .clientRegistrationRepository("test-client", "test-secret", "http://localhost:8080");
        OAuth2AuthorizationRequestResolver resolver = configuration.googleAuthorizationRequestResolver(registrations);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/oauth2/authorization/google");

        OAuth2AuthorizationRequest authorizationRequest = resolver.resolve(request);

        assertNotNull(authorizationRequest);
        assertEquals("select_account", authorizationRequest.getAdditionalParameters().get("prompt"));
    }
}

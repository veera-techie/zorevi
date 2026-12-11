package com.zorevi.auth.config;

import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Rechecks persisted account status so suspension also ends existing browser sessions. */
@Component
public class EnabledAccountFilter extends OncePerRequestFilter {
    private final ObjectProvider<UserRepository> users;
    public EnabledAccountFilter(ObjectProvider<UserRepository> users) { this.users=users; }
    @Override protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith(request.getContextPath() + "/api/");
    }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication auth=SecurityContextHolder.getContext().getAuthentication();
        if(auth!=null && auth.isAuthenticated() && auth.getPrincipal() instanceof UserEntity principal) {
            boolean enabled=users.getObject().findById(principal.getId()).map(UserEntity::isEnabled).orElse(false);
            if(!enabled) {
                new SecurityContextLogoutHandler().logout(request,response,auth);
                SecurityContextHolder.clearContext();
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED,"Account is suspended or no longer available.");
                return;
            }
        }
        chain.doFilter(request,response);
    }
}

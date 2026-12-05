package com.example.demo.security;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Map;
import java.util.Optional;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.example.demo.Entity.AuthSession;
import com.example.demo.Entity.User;
import com.example.demo.repository.AuthSessionRepository;
import com.example.demo.repository.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CryptoService cryptoService;
    private final AuthSessionRepository authSessionRepository;
    private final UserRepository userRepository;

    public JwtAuthFilter(
            JwtService jwtService,
            CryptoService cryptoService,
            AuthSessionRepository authSessionRepository,
            UserRepository userRepository
    ) {
        this.jwtService = jwtService;
        this.cryptoService = cryptoService;
        this.authSessionRepository = authSessionRepository;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            Map<String, Object> claims = jwtService.parseAndValidate(token);
            if (claims != null) {
                Long userId = jwtService.extractUserId(claims);
                String tokenHash = cryptoService.hmacSha256Hex(token);
                Optional<AuthSession> sessionOpt = authSessionRepository.findByTokenHash(tokenHash);
                if (userId != null
                        && sessionOpt.isPresent()
                        && !sessionOpt.get().isRevoked()
                        && sessionOpt.get().getExpiresAt().isAfter(LocalDateTime.now())) {
                    Optional<User> userOpt = userRepository.findById(userId);
                    if (userOpt.isPresent()) {
                        User user = userOpt.get();
                        UsernamePasswordAuthenticationToken auth =
                                new UsernamePasswordAuthenticationToken(user, null, Collections.emptyList());
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    }
                }
            }
        }
        filterChain.doFilter(request, response);
    }
}

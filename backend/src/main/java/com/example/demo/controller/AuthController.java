package com.example.demo.controller;

import java.time.LocalDateTime;
import java.util.*;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.Entity.*;
import com.example.demo.repository.*;
import com.example.demo.security.CryptoService;
import com.example.demo.security.JwtService;
import com.example.demo.service.AuthUserHelper;
import com.example.demo.service.ProfileService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final AuthSessionRepository authSessionRepository;
    private final WeeklyMilestoneRepository weeklyMilestoneRepository;
    private final UserNotificationRepository notificationRepository;
    private final LearningTrackRepository learningTrackRepository;
    private final TrackEnrollmentRepository trackEnrollmentRepository;
    private final ProfileService profileService;
    private final CryptoService cryptoService;
    private final JwtService jwtService;
    private final AuthUserHelper authUserHelper;

    public AuthController(
            UserRepository userRepository,
            AuthSessionRepository authSessionRepository,
            WeeklyMilestoneRepository weeklyMilestoneRepository,
            UserNotificationRepository notificationRepository,
            LearningTrackRepository learningTrackRepository,
            TrackEnrollmentRepository trackEnrollmentRepository,
            ProfileService profileService,
            CryptoService cryptoService,
            JwtService jwtService,
            AuthUserHelper authUserHelper
    ) {
        this.userRepository = userRepository;
        this.authSessionRepository = authSessionRepository;
        this.weeklyMilestoneRepository = weeklyMilestoneRepository;
        this.notificationRepository = notificationRepository;
        this.learningTrackRepository = learningTrackRepository;
        this.trackEnrollmentRepository = trackEnrollmentRepository;
        this.profileService = profileService;
        this.cryptoService = cryptoService;
        this.jwtService = jwtService;
        this.authUserHelper = authUserHelper;
    }

    @PostMapping("/signup")
    @Transactional
    public ResponseEntity<Map<String, Object>> signup(@RequestBody Map<String, String> body) {
        String name = body.getOrDefault("name", "").trim();
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        String branch = body.getOrDefault("branch", "Computer Science").trim();
        String college = body.getOrDefault("college", "").trim();

        if (name.length() < 2) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Full name must be at least 2 characters");
        }
        if (email.isEmpty() || !email.contains("@")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid email address is required");
        }
        if (password.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters");
        }
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }

        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(cryptoService.hashPassword(password));
        user.setBranch(branch.isEmpty() ? "Computer Science" : branch);
        user.setCollege(college.isEmpty() ? "Engineering University" : college);
        user = userRepository.save(user);

        // Initialize user profile, starter milestones, enrollment & welcome notification
        profileService.createDefaultProfile(user);
        seedStarterOnboardingForUser(user);

        String token = issueSessionToken(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "token", token,
                "user", toUserDto(user)
        ));
    }

    @PostMapping("/signin")
    @Transactional
    public ResponseEntity<Map<String, Object>> signin(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");

        if (email.isEmpty() || password.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter both your email address and password.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "No account found with this email address. Please check your email or Sign Up."
                ));

        if (!cryptoService.verifyPassword(password, user.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Incorrect password. Please try again or use Forgot Password."
            );
        }

        String token = issueSessionToken(user);
        return ResponseEntity.ok(Map.of(
                "token", token,
                "user", toUserDto(user)
        ));
    }

    @PostMapping("/forgot-password")
    @Transactional
    public ResponseEntity<Map<String, Object>> forgotPassword(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String currentPassword = body.getOrDefault("currentPassword", "");
        String newPassword = body.getOrDefault("newPassword", "");
        String confirmPassword = body.getOrDefault("confirmPassword", "");

        if (email.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email address is required.");
        }
        if (currentPassword.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is required.");
        }
        if (newPassword.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters.");
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password and confirm password do not match.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No account found with that email address."
                ));

        if (!cryptoService.verifyPassword(currentPassword, user.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Current password is incorrect. Please check and try again."
            );
        }

        if (cryptoService.verifyPassword(newPassword, user.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "New password must be different from your current password."
            );
        }

        user.setPasswordHash(cryptoService.hashPassword(newPassword));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "updated", true,
                "message", "Password updated successfully! You can now sign in with your new password."
        ));
    }

    @PostMapping("/signout")
    @Transactional
    public ResponseEntity<Map<String, Object>> signout(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            String tokenHash = cryptoService.hmacSha256Hex(token);
            authSessionRepository.findByTokenHash(tokenHash).ifPresent(session -> {
                session.setRevoked(true);
                authSessionRepository.save(session);
            });
        }
        return ResponseEntity.ok(Map.of("signedOut", true));
    }

    @GetMapping("/me")
    public Map<String, Object> me() {
        User user = authUserHelper.requireCurrentUser();
        return toUserDto(user);
    }

    private String issueSessionToken(User user) {
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getName());
        String tokenHash = cryptoService.hmacSha256Hex(token);
        AuthSession session = AuthSession.builder()
                .user(user)
                .tokenHash(tokenHash)
                .expiresAt(LocalDateTime.now().plusSeconds(jwtService.getExpirationMs() / 1000))
                .revoked(false)
                .build();
        authSessionRepository.save(session);
        return token;
    }

    private void seedStarterOnboardingForUser(User user) {
        weeklyMilestoneRepository.saveAll(List.of(
                WeeklyMilestone.builder().user(user).dayLabel("Mon").taskTitle("Solve Two Sum & Hashing Patterns").category("DSA").completed(false).sortOrder(1).build(),
                WeeklyMilestone.builder().user(user).dayLabel("Tue").taskTitle("Review Sliding Window Cheatsheet").category("Review").completed(false).sortOrder(2).build(),
                WeeklyMilestone.builder().user(user).dayLabel("Wed").taskTitle("Practice Valid Parentheses (Stacks)").category("DSA").completed(false).sortOrder(3).build(),
                WeeklyMilestone.builder().user(user).dayLabel("Thu").taskTitle("Take Your First AI Technical Mock").category("AI Mock").completed(false).sortOrder(4).build()
        ));
        learningTrackRepository.findBySlug("blind75").ifPresent(track ->
                trackEnrollmentRepository.save(TrackEnrollment.builder().user(user).track(track).progress(0).build()));
        notificationRepository.save(UserNotification.builder()
                .user(user)
                .message("Welcome to Intervexa AI! Upload your resume or start your first coding challenge.")
                .timeLabel("Just now")
                .isRead(false)
                .build());
    }

    private Map<String, Object> toUserDto(User user) {
        String first = user.getName().contains(" ")
                ? user.getName().substring(0, user.getName().indexOf(' '))
                : user.getName();
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId());
        map.put("name", user.getName());
        map.put("first", first);
        map.put("email", user.getEmail());
        map.put("branch", user.getBranch());
        map.put("college", user.getCollege());
        map.put("role", "Candidate");
        return map;
    }
}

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
import com.example.demo.service.EmailService;
import com.example.demo.service.ProfileService;

import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final AuthSessionRepository authSessionRepository;
    private final WeeklyMilestoneRepository weeklyMilestoneRepository;
    private final UserNotificationRepository notificationRepository;
    private final LearningTrackRepository learningTrackRepository;
    private final TrackEnrollmentRepository trackEnrollmentRepository;
    private final ProfileService profileService;
    private final EmailService emailService;
    private final CryptoService cryptoService;
    private final JwtService jwtService;
    private final AuthUserHelper authUserHelper;

    public AuthController(
            UserRepository userRepository,
            UserProfileRepository userProfileRepository,
            AuthSessionRepository authSessionRepository,
            WeeklyMilestoneRepository weeklyMilestoneRepository,
            UserNotificationRepository notificationRepository,
            LearningTrackRepository learningTrackRepository,
            TrackEnrollmentRepository trackEnrollmentRepository,
            ProfileService profileService,
            EmailService emailService,
            CryptoService cryptoService,
            JwtService jwtService,
            AuthUserHelper authUserHelper
    ) {
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.authSessionRepository = authSessionRepository;
        this.weeklyMilestoneRepository = weeklyMilestoneRepository;
        this.notificationRepository = notificationRepository;
        this.learningTrackRepository = learningTrackRepository;
        this.trackEnrollmentRepository = trackEnrollmentRepository;
        this.profileService = profileService;
        this.emailService = emailService;
        this.cryptoService = cryptoService;
        this.jwtService = jwtService;
        this.authUserHelper = authUserHelper;
    }

    private static final java.util.regex.Pattern STRICT_EMAIL_PATTERN = java.util.regex.Pattern.compile(
            "^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]{0,62}[a-zA-Z0-9])?@[a-zA-Z0-9-]+(?:\\.[a-zA-Z0-9-]+)*\\.[a-zA-Z]{2,}$"
    );
    private static final java.util.regex.Pattern STRICT_NAME_PATTERN = java.util.regex.Pattern.compile(
            "^[a-zA-Z][a-zA-Z\\s.'-]{1,60}$"
    );
    private static final java.util.regex.Pattern VALID_TEXT_FIELD_PATTERN = java.util.regex.Pattern.compile(
            "^[a-zA-Z0-9\\s.,'&()/-]{2,100}$"
    );
    private static final java.util.regex.Pattern STRONG_PASSWORD_PATTERN = java.util.regex.Pattern.compile(
            "^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{6,}$"
    );
    private static final String STRONG_PASSWORD_MSG =
            "Password must be at least 6 characters and include at least 1 uppercase letter, 1 number, and 1 special symbol (e.g., Abc@123).";

    private boolean hasAtLeastTwoLetters(String s) {
        return s != null && s.replaceAll("[^a-zA-Z]", "").length() >= 2;
    }

    @PostMapping("/signup")
    @Transactional
    public ResponseEntity<Map<String, Object>> signup(@RequestBody Map<String, String> body) {
        String name = body.getOrDefault("name", "").trim();
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String password = body.getOrDefault("password", "");
        String branch = body.getOrDefault("branch", "Computer Science").trim();
        String college = body.getOrDefault("college", "").trim();

        if (!STRICT_NAME_PATTERN.matcher(name).matches() || !hasAtLeastTwoLetters(name)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid full name using letters only (e.g., Alex Johnson)."
            );
        }
        if (!STRICT_EMAIL_PATTERN.matcher(email).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid email address (e.g., name@gmail.com)."
            );
        }
        if (!branch.isEmpty() && (!VALID_TEXT_FIELD_PATTERN.matcher(branch).matches() || !hasAtLeastTwoLetters(branch))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid branch / specialization (at least 2 letters, no invalid symbols)."
            );
        }
        if (!college.isEmpty() && (!VALID_TEXT_FIELD_PATTERN.matcher(college).matches() || !hasAtLeastTwoLetters(college))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid college / organization name (at least 2 letters, no invalid symbols)."
            );
        }
        if (!STRONG_PASSWORD_PATTERN.matcher(password).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, STRONG_PASSWORD_MSG);
        }

        Optional<User> existingOpt = userRepository.findByEmail(email);
        if (existingOpt.isPresent() && existingOpt.get().isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }

        User user = existingOpt.orElseGet(User::new);
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(cryptoService.hashPassword(password));
        user.setBranch(branch.isEmpty() ? "Computer Science" : branch);
        user.setCollege(college.isEmpty() ? "Engineering University" : college);
        user.setEmailVerified(false);
        user = userRepository.save(user);

        emailService.generateAndSendOtp(email, name, "SIGNUP");

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "verificationRequired", true,
                "email", email,
                "message", "A 6-digit verification code has been sent to " + email + "."
        ));
    }

    @PostMapping("/verify-signup-otp")
    @Transactional
    public ResponseEntity<Map<String, Object>> verifySignupOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String otp = body.getOrDefault("otp", "").trim();

        if (email.isEmpty() || otp.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email and verification code are required.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found for this email."));

        emailService.verifyOtp(email, "SIGNUP", otp);

        user.setEmailVerified(true);
        user = userRepository.save(user);

        if (userProfileRepository.findByUser_Id(user.getId()).isEmpty()) {
            profileService.createDefaultProfile(user);
            seedStarterOnboardingForUser(user);
        }

        emailService.sendWelcomeEmailAsync(email, user.getName());
        String token = issueSessionToken(user);
        return ResponseEntity.ok(Map.of(
                "token", token,
                "user", toUserDto(user)
        ));
    }

    @PostMapping("/resend-otp")
    @Transactional
    public ResponseEntity<Map<String, Object>> resendOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String purpose = body.getOrDefault("purpose", "SIGNUP").trim().toUpperCase();
        if (!"SIGNUP".equals(purpose) && !"LOGIN".equals(purpose)) {
            purpose = "SIGNUP";
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No account found with that email address."));

        emailService.generateAndSendOtp(email, user.getName(), purpose);
        return ResponseEntity.ok(Map.of(
                "sent", true,
                "message", "A new 6-digit verification code has been sent to " + email + "."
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

        if (!user.isEmailVerified()) {
            emailService.generateAndSendOtp(email, user.getName(), "SIGNUP");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of(
                    "status", 403,
                    "code", "EMAIL_NOT_VERIFIED",
                    "email", email,
                    "message", "Your email is not verified yet. We sent a 6-digit verification code to " + email + "."
            ));
        }

        String token = issueSessionToken(user);
        emailService.sendLoginAlertAsync(email, user.getName());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "user", toUserDto(user)
        ));
    }

    @PostMapping("/login-otp/send")
    @Transactional
    public ResponseEntity<Map<String, Object>> sendLoginOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        if (email.isEmpty() || !email.contains("@")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No account found with this email address. Please Sign Up first."
                ));

        emailService.generateAndSendOtp(email, user.getName(), "LOGIN");
        return ResponseEntity.ok(Map.of(
                "sent", true,
                "email", email,
                "message", "A 6-digit sign-in OTP has been sent to " + email + "."
        ));
    }

    @PostMapping("/login-otp/verify")
    @Transactional
    public ResponseEntity<Map<String, Object>> verifyLoginOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String otp = body.getOrDefault("otp", "").trim();

        if (email.isEmpty() || otp.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email and OTP code are required.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found for this email."));

        emailService.verifyOtp(email, "LOGIN", otp);

        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            user = userRepository.save(user);
            if (userProfileRepository.findByUser_Id(user.getId()).isEmpty()) {
                profileService.createDefaultProfile(user);
                seedStarterOnboardingForUser(user);
            }
        }

        String token = issueSessionToken(user);
        emailService.sendLoginAlertAsync(email, user.getName());
        return ResponseEntity.ok(Map.of(
                "token", token,
                "user", toUserDto(user)
        ));
    }

    @PostMapping("/forgot-password/send-otp")
    @Transactional
    public ResponseEntity<Map<String, Object>> sendForgotPasswordOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        if (!STRICT_EMAIL_PATTERN.matcher(email).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No account found with that email address."
                ));
        emailService.generateAndSendOtp(email, user.getName(), "RESET");
        return ResponseEntity.ok(Map.of(
                "sent", true,
                "email", email,
                "message", "A 6-digit password reset OTP has been sent to " + email + "."
        ));
    }

    @PostMapping("/forgot-password/reset")
    @Transactional
    public ResponseEntity<Map<String, Object>> resetPasswordWithOtp(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String otp = body.getOrDefault("otp", "").trim();
        String newPassword = body.getOrDefault("newPassword", "");
        String confirmPassword = body.getOrDefault("confirmPassword", "");

        if (!STRICT_EMAIL_PATTERN.matcher(email).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        if (!otp.matches("^\\d{6}$")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter the valid 6-digit OTP sent to your email.");
        }
        if (!STRONG_PASSWORD_PATTERN.matcher(newPassword).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, STRONG_PASSWORD_MSG);
        }
        if (!newPassword.equals(confirmPassword)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password and confirm password do not match.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No account found with that email address."
                ));

        emailService.verifyOtp(email, "RESET", otp);

        user.setPasswordHash(cryptoService.hashPassword(newPassword));
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "updated", true,
                "message", "Password reset successfully! You can now sign in with your new password."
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
        if (!STRONG_PASSWORD_PATTERN.matcher(newPassword).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, STRONG_PASSWORD_MSG);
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
        map.put("emailVerified", user.isEmailVerified());
        map.put("role", "Candidate");
        userProfileRepository.findByUser_Id(user.getId())
                .ifPresent(up -> map.put("avatarUrl", up.getAvatarUrl() != null ? up.getAvatarUrl() : ""));
        return map;
    }
}

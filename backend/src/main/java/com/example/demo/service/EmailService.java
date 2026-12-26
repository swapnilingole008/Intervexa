package com.example.demo.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.demo.Entity.EmailOtp;
import com.example.demo.repository.EmailOtpRepository;
import com.example.demo.security.CryptoService;

import jakarta.mail.internet.MimeMessage;

@Service
public class EmailService {

    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_OTP_ATTEMPTS = 5;

    private final JavaMailSender mailSender;
    private final EmailOtpRepository emailOtpRepository;
    private final CryptoService cryptoService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.mail.from:noreply@intervexa.ai}")
    private String fromAddress;

    public EmailService(
            @Autowired(required = false) JavaMailSender mailSender,
            EmailOtpRepository emailOtpRepository,
            CryptoService cryptoService
    ) {
        this.mailSender = mailSender;
        this.emailOtpRepository = emailOtpRepository;
        this.cryptoService = cryptoService;
    }

    public boolean isSmtpConfigured() {
        return mailSender != null
                && mailUsername != null && !mailUsername.isBlank() && !"YOUR_SMTP_EMAIL".equals(mailUsername)
                && mailPassword != null && !mailPassword.isBlank() && !"YOUR_SMTP_APP_PASSWORD".equals(mailPassword);
    }

    @Transactional
    public void generateAndSendOtp(String email, String userName, String purpose) {
        if (!isSmtpConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "SMTP is not configured yet. Please add your email and App Password in backend/src/main/resources/application.properties."
            );
        }

        String normalizedEmail = email.trim().toLowerCase();
        // Invalidate any previous unused OTP for this email + purpose
        emailOtpRepository.findTopByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(normalizedEmail, purpose)
                .ifPresent(prev -> {
                    prev.setUsed(true);
                    emailOtpRepository.save(prev);
                });

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        String otpHash = cryptoService.hmacSha256Hex(normalizedEmail + ":" + purpose + ":" + otp);

        EmailOtp record = EmailOtp.builder()
                .email(normalizedEmail)
                .otpHash(otpHash)
                .purpose(purpose)
                .expiresAt(LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES))
                .attempts(0)
                .used(false)
                .build();
        emailOtpRepository.save(record);

        String subject = "LOGIN".equals(purpose)
                ? "Intervexa AI — Your Sign-In Verification Code"
                : "Intervexa AI — Verify Your Email Address";

        String heading = "LOGIN".equals(purpose)
                ? "Sign In Verification Code"
                : "Confirm Your Email Address";

        String bodyCopy = "LOGIN".equals(purpose)
                ? "Use the 6-digit code below to sign in to your Intervexa AI account."
                : "Welcome to Intervexa AI! Enter the 6-digit verification code below to activate your account.";

        String html = buildOtpHtml(userName, heading, bodyCopy, otp);
        sendHtmlEmailStrict(normalizedEmail, subject, html);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW, noRollbackFor = ResponseStatusException.class)
    public void verifyOtp(String email, String purpose, String code) {
        String normalizedEmail = email.trim().toLowerCase();
        String trimmedCode = code == null ? "" : code.trim();

        if (!trimmedCode.matches("\\d{6}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a valid 6-digit verification code.");
        }

        EmailOtp record = emailOtpRepository
                .findTopByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(normalizedEmail, purpose)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No active verification code found. Please request a new code."
                ));

        if (record.getExpiresAt().isBefore(LocalDateTime.now())) {
            record.setUsed(true);
            emailOtpRepository.saveAndFlush(record);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verification code has expired. Please request a new one.");
        }

        if (record.getAttempts() >= MAX_OTP_ATTEMPTS) {
            record.setUsed(true);
            emailOtpRepository.saveAndFlush(record);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Maximum 5 incorrect attempts reached. Redirecting to home page.");
        }

        String candidateHash = cryptoService.hmacSha256Hex(normalizedEmail + ":" + purpose + ":" + trimmedCode);
        if (!candidateHash.equals(record.getOtpHash())) {
            int nextAttempts = record.getAttempts() + 1;
            record.setAttempts(nextAttempts);
            int remaining = MAX_OTP_ATTEMPTS - nextAttempts;
            if (remaining <= 0) {
                record.setUsed(true);
                emailOtpRepository.saveAndFlush(record);
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Maximum 5 incorrect attempts reached. Redirecting to home page."
                );
            }
            emailOtpRepository.saveAndFlush(record);
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Incorrect verification code. " + remaining + " attempt(s) remaining."
            );
        }

        record.setUsed(true);
        emailOtpRepository.saveAndFlush(record);
    }

    public void sendLoginAlertAsync(String email, String userName) {
        if (!isSmtpConfigured()) return;
        String timeStr = LocalDateTime.now().format(DateTimeFormatter.ofPattern("MMM dd, yyyy 'at' hh:mm a", Locale.US));
        String html = "<div style='font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border-radius:16px;background:#0f172a;color:#f8fafc;border:1px solid #334155'>"
                + "<h2 style='color:#a855f7;margin:0 0 12px'>New Sign-In Detected</h2>"
                + "<p style='color:#cbd5e1;font-size:14px;line-height:1.6'>Hi <strong>" + escapeHtml(userName) + "</strong>,</p>"
                + "<p style='color:#cbd5e1;font-size:14px;line-height:1.6'>Your Intervexa AI account was signed in on <strong>" + timeStr + "</strong>.</p>"
                + "<p style='color:#94a3b8;font-size:12px;margin-top:18px'>If this wasn't you, reset your password immediately from the Sign In page.</p>"
                + "</div>";
        try {
            sendHtmlEmailStrict(email, "Intervexa AI — New Sign-In Alert", html);
        } catch (Exception ignored) {
            // Do not fail successful sign-in if security notification email encounters transient SMTP latency
        }
    }

    public void sendWelcomeEmailAsync(String email, String userName) {
        if (!isSmtpConfigured()) return;
        String html = "<div style='font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;border-radius:16px;background:#0f172a;color:#f8fafc;border:1px solid #334155'>"
                + "<h2 style='color:#a855f7;margin:0 0 12px'>Welcome to Intervexa AI!</h2>"
                + "<p style='color:#cbd5e1;font-size:14px;line-height:1.6'>Hi <strong>" + escapeHtml(userName) + "</strong>,</p>"
                + "<p style='color:#cbd5e1;font-size:14px;line-height:1.6'>Your email is verified and your account is ready. Jump into AI mock interviews, DSA coding challenges, and readiness analytics.</p>"
                + "</div>";
        try {
            sendHtmlEmailStrict(email, "Welcome to Intervexa AI", html);
        } catch (Exception ignored) {
        }
    }

    private void sendHtmlEmailStrict(String to, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            String sender = (fromAddress != null && !fromAddress.isBlank()) ? fromAddress : mailUsername;
            helper.setFrom(sender);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to send email via SMTP (" + ex.getMessage() + "). Verify spring.mail.username and App Password in application.properties."
            );
        }
    }

    private String buildOtpHtml(String name, String heading, String copy, String otp) {
        String safeName = escapeHtml(name != null && !name.isBlank() ? name : "Candidate");
        return "<div style='font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;border-radius:16px;background:#0b1021;color:#f8fafc;border:1px solid rgba(168,85,247,0.35)'>"
                + "<div style='font-size:12px;font-weight:700;letter-spacing:1px;color:#a855f7;text-transform:uppercase'>Intervexa AI</div>"
                + "<h2 style='margin:8px 0 12px;color:#ffffff'>" + escapeHtml(heading) + "</h2>"
                + "<p style='color:#cbd5e1;font-size:14px;line-height:1.6'>Hi <strong>" + safeName + "</strong>,</p>"
                + "<p style='color:#cbd5e1;font-size:14px;line-height:1.6'>" + escapeHtml(copy) + "</p>"
                + "<div style='margin:22px 0;padding:18px;border-radius:12px;background:#1e1b4b;text-align:center;border:1px solid rgba(168,85,247,0.4)'>"
                + "<span style='font-family:monospace;font-size:32px;font-weight:900;letter-spacing:8px;color:#ffffff'>" + otp + "</span>"
                + "</div>"
                + "<p style='color:#94a3b8;font-size:12px'>This code expires in " + OTP_EXPIRY_MINUTES + " minutes. Never share it with anyone.</p>"
                + "</div>";
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}

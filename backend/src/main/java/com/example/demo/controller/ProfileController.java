package com.example.demo.controller;

import java.util.*;

import org.springframework.web.bind.annotation.*;

import com.example.demo.Entity.User;
import com.example.demo.service.AuthUserHelper;
import com.example.demo.service.CodingService;
import com.example.demo.service.ProfileService;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final AuthUserHelper authUserHelper;
    private final ProfileService profileService;
    private final CodingService codingService;

    public ProfileController(
            AuthUserHelper authUserHelper,
            ProfileService profileService,
            CodingService codingService
    ) {
        this.authUserHelper = authUserHelper;
        this.profileService = profileService;
        this.codingService = codingService;
    }

    @GetMapping
    public Map<String, Object> getProfile(@RequestParam(defaultValue = "2026") int year) {
        User user = authUserHelper.requireCurrentUser();
        return profileService.getFullProfile(user, year);
    }

    @PutMapping
    public Map<String, Object> updateProfile(@RequestBody Map<String, Object> body) {
        User user = authUserHelper.requireCurrentUser();
        return profileService.updateProfile(user, body);
    }

    @GetMapping("/heatmap")
    public Map<String, Object> getHeatmap(@RequestParam(defaultValue = "2026") int year) {
        User user = authUserHelper.requireCurrentUser();
        return codingService.getContributionHeatmap(user, year);
    }

    @PostMapping("/verify-password")
    public Map<String, Object> verifyPassword(@RequestBody Map<String, String> body) {
        User user = authUserHelper.requireCurrentUser();
        String currentPassword = body.getOrDefault("currentPassword", "");
        boolean ok = profileService.verifyCurrentPassword(user, currentPassword);
        if (!ok) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Current password is incorrect. Please try again."
            );
        }
        return Map.of("verified", true);
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(@RequestBody Map<String, String> body) {
        User user = authUserHelper.requireCurrentUser();
        String currentPassword = body.getOrDefault("currentPassword", "");
        String newPassword = body.getOrDefault("newPassword", "");
        String confirmPassword = body.getOrDefault("confirmPassword", "");
        if (!newPassword.equals(confirmPassword)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "New password and confirm password do not match."
            );
        }
        profileService.changePassword(user, currentPassword, newPassword);
        return Map.of("updated", true, "message", "Password updated successfully!");
    }
}

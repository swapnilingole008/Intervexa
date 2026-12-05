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
}

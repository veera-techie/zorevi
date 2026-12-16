package com.zorevi.designer.controller;

import com.zorevi.admin.dto.AdminOperationDtos.PayoutDetailsRequest;
import com.zorevi.admin.dto.AdminOperationDtos.PayoutItem;
import com.zorevi.admin.service.AdminOperationsService;
import com.zorevi.designer.service.DesignerEarningsService;
import com.zorevi.designer.service.DesignerEarningsService.EarningsSummaryResponse;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping({"/api/personal-stylist/earnings", "/api/designer/earnings"})
public class DesignerEarningsController {
    private final DesignerEarningsService earningsService;
    private final AdminOperationsService operations;

    public DesignerEarningsController(DesignerEarningsService earningsService, AdminOperationsService operations) {
        this.earningsService = earningsService;
        this.operations = operations;
    }

    @GetMapping("/summary")
    public EarningsSummaryResponse summary(Authentication auth) {
        return earningsService.getSummary(user(auth));
    }

    @PostMapping("/payouts/{bookingReference}")
    public PayoutItem requestPayout(Authentication auth, @PathVariable String bookingReference,
            @Valid @RequestBody PayoutDetailsRequest request) {
        return operations.requestPayout(user(auth), bookingReference, request);
    }

    private UserEntity user(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UserEntity u)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in with a stylist account.");
        }
        return u;
    }
}

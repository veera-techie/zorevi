package com.zorevi.catalog.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import com.zorevi.catalog.entity.PlatformAdminSettingEntity;
import com.zorevi.catalog.repository.PlatformAdminSettingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

@Service
public class PlatformAdminSettingService {
    private static final Set<String> ALLOWED_KEYS = Set.of("pricing", "commission", "cancellation_policy");
    private static final BigDecimal DEFAULT_COMMISSION_RATE = new BigDecimal("5");
    private final PlatformAdminSettingRepository settings;
    private final JsonMapper mapper;

    public PlatformAdminSettingService(PlatformAdminSettingRepository settings, JsonMapper mapper) {
        this.settings = settings;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public Map<String, Object> get(String key) {
        String normalized = normalize(key);
        return settings.findById(normalized).map(row -> parse(row.getValueJson())).orElseGet(() -> defaultsFor(normalized));
    }

    @Transactional(transactionManager = "transactionManager")
    public Map<String, Object> save(String key, Map<String, Object> value) {
        String normalized = normalize(key);
        Map<String, Object> payload = value == null ? Map.of() : value;
        if ("cancellation_policy".equals(normalized)) {
            validateCancellationPolicy(payload);
        } else if ("commission".equals(normalized)) {
            validateCommission(payload);
        }
        try {
            String json = mapper.writeValueAsString(payload);
            PlatformAdminSettingEntity row = settings.findById(normalized).orElseGet(() -> new PlatformAdminSettingEntity(normalized, json));
            if (settings.existsById(normalized)) row.update(json);
            settings.save(row);
            return Map.copyOf(payload);
        } catch (ResponseStatusException rse) {
            throw rse;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not save admin settings.");
        }
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public BigDecimal getStandardCommissionRatePercent() {
        Map<String, Object> cfg = get("commission");
        Object raw = cfg.get("standardRate");
        if (raw == null) return DEFAULT_COMMISSION_RATE;
        try {
            BigDecimal rate = new BigDecimal(String.valueOf(raw));
            if (rate.signum() < 0 || rate.compareTo(new BigDecimal("100")) >= 0) return DEFAULT_COMMISSION_RATE;
            return rate;
        } catch (Exception ignored) {
            return DEFAULT_COMMISSION_RATE;
        }
    }

    @Transactional(readOnly = true, transactionManager = "transactionManager")
    public CancellationPolicyConfig getCancellationPolicyConfig() {
        Map<String, Object> cfg = get("cancellation_policy");
        int graceMinutes = asPositiveInt(cfg.get("gracePeriodMinutes"), 10);
        int normalHours = asPositiveInt(cfg.get("normalCancellationHours"), 24);
        int noShowMinutes = asPositiveInt(cfg.get("noShowGraceMinutes"), 30);
        boolean applyCommissionToNoShow = Boolean.TRUE.equals(cfg.get("applyCommissionToNoShow"));
        List<RefundTier> tiers = new ArrayList<>();
        Object rawTiers = cfg.get("tiers");
        if (rawTiers instanceof List<?> list) {
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    int minHours = asNonNegativeInt(m.get("minHoursBeforeAppointment"), 0);
                    Integer maxHours = m.get("maxHoursBeforeAppointment") == null ? null
                            : asNonNegativeInt(m.get("maxHoursBeforeAppointment"), 0);
                    BigDecimal pct = asPercent(m.get("refundPercent"));
                    String label = m.get("label") == null ? null : String.valueOf(m.get("label"));
                    if (pct != null) {
                        tiers.add(new RefundTier(minHours, maxHours, pct, label));
                    }
                }
            }
        }
        return new CancellationPolicyConfig(graceMinutes, normalHours, noShowMinutes, applyCommissionToNoShow, List.copyOf(tiers));
    }

    private void validateCancellationPolicy(Map<String, Object> payload) {
        int grace = asPositiveInt(payload.get("gracePeriodMinutes"), 10);
        if (grace < 1 || grace > 120) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Grace period minutes must be between 1 and 120.");
        }
        Object rawTiers = payload.get("tiers");
        if (rawTiers instanceof List<?> list) {
            for (Object item : list) {
                if (!(item instanceof Map<?, ?> m)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each cancellation tier must be an object.");
                }
                BigDecimal pct = asPercent(m.get("refundPercent"));
                if (pct == null || pct.signum() < 0 || pct.compareTo(new BigDecimal("100")) > 0) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tier refund percentage must be between 0 and 100.");
                }
            }
        }
    }

    private void validateCommission(Map<String, Object> payload) {
        if (payload.containsKey("standardRate")) {
            BigDecimal rate = asPercent(payload.get("standardRate"));
            if (rate == null || rate.signum() < 0 || rate.compareTo(new BigDecimal("50")) > 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Standard commission rate must be between 0% and 50%.");
            }
        }
    }

    private Map<String, Object> defaultsFor(String key) {
        if ("commission".equals(key)) {
            return Map.of(
                    "standardRate", 5,
                    "vipRate", 5,
                    "introductoryRate", 5,
                    "payoutCycle", "WEEKLY_WEDNESDAY",
                    "minimumPayoutThreshold", 500);
        }
        if ("cancellation_policy".equals(key)) {
            return Map.of(
                    "gracePeriodMinutes", 10,
                    "normalCancellationHours", 24,
                    "noShowGraceMinutes", 30,
                    "applyCommissionToNoShow", false,
                    "tiers", List.of());
        }
        return Map.of();
    }

    private int asPositiveInt(Object raw, int fallback) {
        if (raw == null) return fallback;
        try {
            int val = Integer.parseInt(String.valueOf(raw));
            return val > 0 ? val : fallback;
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private int asNonNegativeInt(Object raw, int fallback) {
        if (raw == null) return fallback;
        try {
            int val = Integer.parseInt(String.valueOf(raw));
            return Math.max(0, val);
        } catch (Exception ignored) {
            return fallback;
        }
    }

    private BigDecimal asPercent(Object raw) {
        if (raw == null) return null;
        try {
            return new BigDecimal(String.valueOf(raw));
        } catch (Exception ignored) {
            return null;
        }
    }

    private String normalize(String key) {
        String value = key == null ? "" : key.trim().toLowerCase(java.util.Locale.ROOT);
        if (!ALLOWED_KEYS.contains(value)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin setting not found.");
        return value;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> parse(String body) {
        try {
            return mapper.readValue(body, new tools.jackson.core.type.TypeReference<Map<String, Object>>() {});
        } catch (Exception exception) {
            throw new IllegalStateException("Could not read saved admin settings.", exception);
        }
    }

    public record RefundTier(int minHoursBeforeAppointment, Integer maxHoursBeforeAppointment, BigDecimal refundPercent, String label) {}

    public record CancellationPolicyConfig(int gracePeriodMinutes, int normalCancellationHours, int noShowGraceMinutes,
            boolean applyCommissionToNoShow, List<RefundTier> tiers) {}
}

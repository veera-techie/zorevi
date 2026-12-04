package com.zorevi.catalog.service;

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
    private static final Set<String> ALLOWED_KEYS = Set.of("pricing", "commission");
    private final PlatformAdminSettingRepository settings;
    private final JsonMapper mapper;
    public PlatformAdminSettingService(PlatformAdminSettingRepository settings, JsonMapper mapper) { this.settings = settings; this.mapper = mapper; }

    @Transactional(readOnly=true, transactionManager="transactionManager")
    public Map<String, Object> get(String key) {
        String normalized = normalize(key);
        return settings.findById(normalized).map(row -> parse(row.getValueJson())).orElse(Map.of());
    }

    @Transactional(transactionManager="transactionManager")
    public Map<String, Object> save(String key, Map<String, Object> value) {
        String normalized = normalize(key);
        try {
            String json = mapper.writeValueAsString(value == null ? Map.of() : value);
            PlatformAdminSettingEntity row = settings.findById(normalized).orElseGet(() -> new PlatformAdminSettingEntity(normalized, json));
            if (settings.existsById(normalized)) row.update(json);
            settings.save(row);
            return value == null ? Map.of() : Map.copyOf(value);
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not save admin settings.");
        }
    }

    private String normalize(String key) {
        String value = key == null ? "" : key.trim().toLowerCase(java.util.Locale.ROOT);
        if (!ALLOWED_KEYS.contains(value)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Admin setting not found.");
        return value;
    }
    @SuppressWarnings("unchecked")
    private Map<String, Object> parse(String body) {
        try { return mapper.readValue(body, new tools.jackson.core.type.TypeReference<Map<String, Object>>() {}); }
        catch (Exception exception) { throw new IllegalStateException("Could not read saved admin settings.", exception); }
    }
}

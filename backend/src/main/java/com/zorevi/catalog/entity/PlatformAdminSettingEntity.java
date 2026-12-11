package com.zorevi.catalog.entity;

import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "platform_admin_settings")
public class PlatformAdminSettingEntity {
    @Id @Column(name = "setting_key", nullable = false, length = 80) private String key;
    @Column(name = "value_json", nullable = false, columnDefinition = "text") private String valueJson;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
    protected PlatformAdminSettingEntity() {}
    public PlatformAdminSettingEntity(String key, String valueJson) { this.key = key; this.valueJson = valueJson; this.updatedAt = Instant.now(); }
    public void update(String valueJson) { this.valueJson = valueJson; this.updatedAt = Instant.now(); }
    public String getKey() { return key; }
    public String getValueJson() { return valueJson; }
    public Instant getUpdatedAt() { return updatedAt; }
}

package com.zorevi.catalog.controller;

import java.util.List;
import com.zorevi.catalog.dto.FashionCatalogDtos.CategoryResponse;
import com.zorevi.catalog.dto.FashionCatalogDtos.HubResponse;
import com.zorevi.catalog.service.FashionCatalogService;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.catalog.service.PlatformAdminSettingService.CancellationPolicyConfig;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/catalog")
public class FashionCatalogController {
    private final FashionCatalogService catalog;
    private final PlatformAdminSettingService settings;

    @Autowired
    public FashionCatalogController(FashionCatalogService catalog, PlatformAdminSettingService settings) {
        this.catalog = catalog;
        this.settings = settings;
    }

    public FashionCatalogController(FashionCatalogService catalog) {
        this(catalog, null);
    }

    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return catalog.categories(false);
    }

    @GetMapping("/hubs")
    public List<HubResponse> hubs(@RequestParam(required = false) String city) {
        return catalog.hubs(false, city);
    }

    @GetMapping("/hubs/{id}")
    public HubResponse hub(@PathVariable String id) {
        return catalog.hub(id);
    }

    @GetMapping("/cancellation-policy")
    public CancellationPolicyConfig cancellationPolicy() {
        if (settings == null) {
            return new CancellationPolicyConfig(10, 24, 30, false, List.of());
        }
        return settings.getCancellationPolicyConfig();
    }
}

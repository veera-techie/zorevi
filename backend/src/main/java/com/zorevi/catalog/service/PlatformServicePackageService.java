package com.zorevi.catalog.service;

import java.util.List;
import java.util.UUID;
import com.zorevi.catalog.dto.PlatformServicePackageDtos.PackageRequest;
import com.zorevi.catalog.dto.PlatformServicePackageDtos.PackageResponse;
import com.zorevi.catalog.entity.PlatformServicePackageEntity;
import com.zorevi.catalog.repository.PlatformServicePackageRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PlatformServicePackageService {
    private final PlatformServicePackageRepository packages;
    public PlatformServicePackageService(PlatformServicePackageRepository packages) { this.packages = packages; }

    @Transactional(readOnly=true, transactionManager="transactionManager")
    public List<PackageResponse> list() { return packages.findAllByOrderByCategoryNameAscNameAsc().stream().map(this::response).toList(); }

    @Transactional(transactionManager="transactionManager")
    public PackageResponse save(UUID id, PackageRequest request) {
        if (id == null) return response(packages.save(new PlatformServicePackageEntity(request.name().trim(), request.categoryName().trim(), clean(request.description()), request.price(), request.durationMinutes(), request.active())));
        PlatformServicePackageEntity entity = packages.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Service package not found."));
        entity.update(request.name().trim(), request.categoryName().trim(), clean(request.description()), request.price(), request.durationMinutes(), request.active());
        return response(packages.save(entity));
    }

    private PackageResponse response(PlatformServicePackageEntity entity) {
        return new PackageResponse(entity.getId(), entity.getName(), entity.getCategoryName(), entity.getDescription(), entity.getPrice(), entity.getDurationMinutes(), entity.isActive(), entity.getCreatedAt(), entity.getUpdatedAt());
    }
    private String clean(String value) { return StringUtils.hasText(value) ? value.trim() : null; }
}

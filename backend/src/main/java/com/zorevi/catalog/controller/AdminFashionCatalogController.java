package com.zorevi.catalog.controller;

import java.util.List;
import com.zorevi.catalog.dto.FashionCatalogDtos.*;
import com.zorevi.catalog.service.FashionCatalogService;
import com.zorevi.catalog.service.PlatformServicePackageService;
import com.zorevi.catalog.service.PlatformAdminSettingService;
import com.zorevi.catalog.dto.PlatformServicePackageDtos.PackageRequest;
import com.zorevi.catalog.dto.PlatformServicePackageDtos.PackageResponse;
import com.zorevi.designer.dto.DesignerCatalogDtos.AdminServiceResponse;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import jakarta.validation.Valid;
import java.util.UUID;
import java.util.Map;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/catalog")
public class AdminFashionCatalogController {
    private final FashionCatalogService catalog;
    private final PlatformServicePackageService packages;
    private final PlatformAdminSettingService settings;
    private final DesignerServiceRepository designerServices;
    private final DesignerProfileRepository designerProfiles;
    public AdminFashionCatalogController(FashionCatalogService catalog, PlatformServicePackageService packages, PlatformAdminSettingService settings,
                                         DesignerServiceRepository designerServices, DesignerProfileRepository designerProfiles){
        this.catalog=catalog;this.packages=packages;this.settings=settings;
        this.designerServices=designerServices;this.designerProfiles=designerProfiles;
    }
    @GetMapping("/categories") public List<CategoryResponse> categories(){return catalog.categories(true);}
    @PutMapping("/categories/{id}") public CategoryResponse saveCategory(@PathVariable String id,@Valid @RequestBody CategoryRequest request){return catalog.saveCategory(id,request);}
    @DeleteMapping("/categories/{id}") public void deleteCategory(@PathVariable String id){catalog.deleteCategory(id);}
    @GetMapping("/hubs") public List<HubResponse> hubs(){return catalog.hubs(true,null);}
    @PutMapping("/hubs/{id}") public HubResponse saveHub(@PathVariable String id,@Valid @RequestBody HubRequest request){return catalog.saveHub(id,request);}
    @PutMapping("/hubs") public HubResponse createHub(@Valid @RequestBody HubRequest request){return catalog.saveHub(null,request);}
    @DeleteMapping("/hubs/{id}") public void deleteHub(@PathVariable String id){catalog.deleteHub(id);}
    @GetMapping({"/personal-stylist-services", "/designer-services"})
    public List<AdminServiceResponse> designerServices(){
        return designerServices.findAllByOrderByCreatedAtDesc().stream()
            .map(service -> new AdminServiceResponse(
                service.getId(),
                service.getDesignerId(),
                designerProfiles.findById(service.getDesignerId())
                    .map(profile -> profile.getDisplayName())
                    .orElse("Unknown personal stylist"),
                service.getName(),
                service.getCategoryId(),
                service.getCategoryName(),
                service.getDescription(),
                service.getPrice(),
                service.getDurationMinutes(),
                service.isActive(),
                service.getCreatedAt(),
                service.getUpdatedAt()
            ))
            .toList();
    }
    @GetMapping("/service-packages") public List<PackageResponse> packages(){return packages.list();}
    @PutMapping("/service-packages") public PackageResponse createPackage(@Valid @RequestBody PackageRequest request){return packages.save(null,request);}
    @PutMapping("/service-packages/{id}") public PackageResponse updatePackage(@PathVariable UUID id,@Valid @RequestBody PackageRequest request){return packages.save(id,request);}
    @GetMapping("/settings/{key}") public Map<String,Object> setting(@PathVariable String key){return settings.get(key);}
    @PutMapping("/settings/{key}") public Map<String,Object> saveSetting(@PathVariable String key,@RequestBody Map<String,Object> value){return settings.save(key,value);}
}

package com.zorevi.designer.controller;

import java.io.IOException;
import java.util.List;
import java.util.UUID;
import com.zorevi.designer.dto.DesignerCatalogDtos.*;
import com.zorevi.designer.service.DesignerCatalogService;
import com.zorevi.user.entity.UserEntity;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping({"/api/personal-stylist/catalog", "/api/designer/catalog"})
public class DesignerCatalogController {
    private final DesignerCatalogService catalog;
    public DesignerCatalogController(DesignerCatalogService catalog){this.catalog=catalog;}
    @GetMapping("/services") public List<ServiceResponse> services(Authentication auth){return catalog.services(user(auth));}
    @PostMapping("/services") public ServiceResponse createService(Authentication auth,@Valid @org.springframework.web.bind.annotation.RequestBody ServiceRequest request){return catalog.createService(user(auth),request);}
    @PutMapping("/services/{id}") public ServiceResponse updateService(Authentication auth,@PathVariable UUID id,@Valid @org.springframework.web.bind.annotation.RequestBody ServiceRequest request){return catalog.updateService(user(auth),id,request);}
    @DeleteMapping("/services/{id}") public void deleteService(Authentication auth,@PathVariable UUID id){catalog.deleteService(user(auth),id);}
    @GetMapping("/portfolio") public List<PortfolioResponse> portfolio(Authentication auth){return catalog.portfolio(user(auth));}
    @PostMapping(value="/portfolio",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public PortfolioResponse addPortfolio(Authentication auth,@RequestParam String title,@RequestParam String categoryName,@RequestParam(required=false) String categoryId,@RequestParam(required=false) String description,@RequestParam(defaultValue="0") int displayOrder,@RequestPart("file") MultipartFile file)throws IOException{return catalog.addPortfolio(user(auth),title,categoryId,categoryName,description,displayOrder,file);}
    @DeleteMapping("/portfolio/{id}") public void deletePortfolio(Authentication auth,@PathVariable UUID id){catalog.deletePortfolio(user(auth),id);}
    @GetMapping("/portfolio/{id}/file") public ResponseEntity<Resource> portfolioFile(Authentication auth,@PathVariable UUID id){var path=catalog.portfolioFile(user(auth),id);return ResponseEntity.ok().contentType(MediaTypeFactoryForImages.from(path)).header(HttpHeaders.CONTENT_DISPOSITION,"inline; filename=\""+path.getFileName()+"\"").body(new FileSystemResource(path));}
    private UserEntity user(Authentication auth){if(auth==null||!(auth.getPrincipal() instanceof UserEntity user))throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sign in to manage your personal stylist catalog.");return user;}
    private static final class MediaTypeFactoryForImages {static MediaType from(java.nio.file.Path path){String name=path.getFileName().toString().toLowerCase(java.util.Locale.ROOT);if(name.endsWith(".png"))return MediaType.IMAGE_PNG;if(name.endsWith(".webp"))return MediaType.parseMediaType("image/webp");return MediaType.IMAGE_JPEG;}}
}

package com.zorevi.designer.service;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import com.zorevi.designer.dto.DesignerCatalogDtos.*;
import com.zorevi.designer.entity.DesignerPortfolioItemEntity;
import com.zorevi.designer.entity.DesignerServiceEntity;
import com.zorevi.designer.repository.DesignerPortfolioItemRepository;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerServiceRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DesignerCatalogService {
 private final DesignerServiceRepository services; private final DesignerPortfolioItemRepository portfolio; private final DesignerProfileRepository profiles; private final DesignerPortfolioFileStorage files;
 public DesignerCatalogService(DesignerServiceRepository services,DesignerPortfolioItemRepository portfolio,DesignerProfileRepository profiles,DesignerPortfolioFileStorage files){this.services=services;this.portfolio=portfolio;this.profiles=profiles;this.files=files;}
 @Transactional(transactionManager="transactionManager",readOnly=true) public List<ServiceResponse> services(UserEntity user){requireDesigner(user);return services.findAllByDesignerIdOrderByCreatedAtDesc(user.getId()).stream().map(this::serviceResponse).toList();}
 @Transactional(transactionManager="transactionManager",readOnly=true)
 public List<AdminDesignerServiceResponse> adminServices(UserEntity user){
     if(user==null||!user.getRoles().contains(UserRole.ADMIN)){
         throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Admin access is required.");
     }
     return services.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC,"createdAt"))
             .stream()
             .map(service -> new AdminDesignerServiceResponse(
                     service.getId(),
                     service.getDesignerId(),
                     profiles.findById(service.getDesignerId()).map(com.zorevi.designer.entity.DesignerProfileEntity::getDisplayName).orElse("Unknown designer"),
                     service.getName(),
                     service.getCategoryName(),
                     service.getDescription(),
                     service.getPrice(),
                     service.getDurationMinutes(),
                     service.isActive(),
                     service.getCreatedAt(),
                     service.getUpdatedAt()))
             .toList();
 }
 @Transactional(transactionManager="transactionManager") public ServiceResponse createService(UserEntity user,ServiceRequest request){requireProfile(user);return serviceResponse(services.save(new DesignerServiceEntity(user.getId(),request.name().trim(),clean(request.categoryId()),request.categoryName().trim(),clean(request.description()),request.price(),request.durationMinutes(),request.active())));}
 @Transactional(transactionManager="transactionManager") public ServiceResponse updateService(UserEntity user,UUID id,ServiceRequest request){requireProfile(user);DesignerServiceEntity entity=services.findByIdAndDesignerId(id,user.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Service not found."));entity.update(request.name().trim(),clean(request.categoryId()),request.categoryName().trim(),clean(request.description()),request.price(),request.durationMinutes(),request.active());return serviceResponse(entity);}
 @Transactional(transactionManager="transactionManager") public void deleteService(UserEntity user,UUID id){requireProfile(user);DesignerServiceEntity entity=services.findByIdAndDesignerId(id,user.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Service not found."));services.delete(entity);}
 @Transactional(transactionManager="transactionManager",readOnly=true) public List<PortfolioResponse> portfolio(UserEntity user){requireDesigner(user);return portfolio.findAllByDesignerIdOrderByDisplayOrderAscCreatedAtDesc(user.getId()).stream().map(this::portfolioResponse).toList();}
 @Transactional(transactionManager="transactionManager") public PortfolioResponse addPortfolio(UserEntity user,String title,String categoryId,String categoryName,String description,int displayOrder,MultipartFile upload)throws IOException{requireProfile(user);if(!StringUtils.hasText(title)||!StringUtils.hasText(categoryName))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Project title and category are required.");String key=files.save(user.getId(),upload);try{String original=java.nio.file.Path.of(upload.getOriginalFilename()).getFileName().toString();DesignerPortfolioItemEntity entity=portfolio.save(new DesignerPortfolioItemEntity(user.getId(),title.trim(),clean(categoryId),categoryName.trim(),clean(description),key,original,upload.getContentType(),upload.getSize(),displayOrder));return portfolioResponse(entity);}catch(RuntimeException exception){files.delete(key);throw exception;}}
 @Transactional(transactionManager="transactionManager") public void deletePortfolio(UserEntity user,UUID id){requireProfile(user);DesignerPortfolioItemEntity entity=portfolio.findByIdAndDesignerId(id,user.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Portfolio item not found."));portfolio.delete(entity);files.delete(entity.getStorageKey());}
 @Transactional(transactionManager="transactionManager",readOnly=true) public Path portfolioFile(UserEntity user,UUID id){requireDesigner(user);DesignerPortfolioItemEntity entity=portfolio.findByIdAndDesignerId(id,user.getId()).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Portfolio item not found."));return files.resolve(entity.getStorageKey());}
 private void requireProfile(UserEntity user){requireDesigner(user);if(!profiles.existsById(user.getId()))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Designer profile not found.");}
 private void requireDesigner(UserEntity user){if(user==null||!user.getRoles().contains(UserRole.DESIGNER))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"An approved designer account is required.");}
 private String clean(String s){return StringUtils.hasText(s)?s.trim():null;}
 private ServiceResponse serviceResponse(DesignerServiceEntity e){return new ServiceResponse(e.getId(),e.getName(),e.getCategoryId(),e.getCategoryName(),e.getDescription(),e.getPrice(),e.getDurationMinutes(),e.isActive(),e.getCreatedAt(),e.getUpdatedAt());}
 private PortfolioResponse portfolioResponse(DesignerPortfolioItemEntity e){return new PortfolioResponse(e.getId(),e.getTitle(),e.getCategoryId(),e.getCategoryName(),e.getDescription(),"/api/designer/catalog/portfolio/"+e.getId()+"/file",e.getOriginalFilename(),e.getContentType(),e.getFileSize(),e.getDisplayOrder(),e.getCreatedAt());}
}

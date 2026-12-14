package com.zorevi.catalog.service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import com.zorevi.catalog.dto.FashionCatalogDtos.*;
import com.zorevi.catalog.entity.FashionCategoryEntity;
import com.zorevi.catalog.entity.FashionHubEntity;
import com.zorevi.catalog.repository.FashionCategoryRepository;
import com.zorevi.catalog.repository.FashionHubRepository;
import com.zorevi.common.util.PublicIdGenerator;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Service
public class FashionCatalogService {
    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() {};
    private static final TypeReference<List<HubFloor>> FLOOR_LIST = new TypeReference<>() {};
    private final FashionCategoryRepository categories;
    private final FashionHubRepository hubs;
    private final JsonMapper mapper;
    public FashionCatalogService(FashionCategoryRepository categories,FashionHubRepository hubs,JsonMapper mapper){this.categories=categories;this.hubs=hubs;this.mapper=mapper;}

    @Transactional(transactionManager="transactionManager",readOnly=true)
    public List<CategoryResponse> categories(boolean includeInactive){return (includeInactive?categories.findAllByOrderBySortOrderAscNameAsc():categories.findAllByActiveTrueOrderBySortOrderAscNameAsc()).stream().map(this::categoryResponse).toList();}
    @Transactional(transactionManager="transactionManager")
    public CategoryResponse saveCategory(String id,CategoryRequest request){String key=(id==null?request.slug():id).trim().toLowerCase(java.util.Locale.ROOT);String slug=request.slug().trim().toLowerCase(java.util.Locale.ROOT);var existing=categories.findById(key);if(existing.isPresent()){existing.get().update(request.name().trim(),slug,clean(request.description()),request.active(),request.sortOrder());return categoryResponse(categories.save(existing.get()));}if(!key.equals(slug))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Category ID must match its slug when creating a category.");return categoryResponse(categories.save(new FashionCategoryEntity(key,request.name().trim(),slug,clean(request.description()),request.active(),request.sortOrder())));}
    @Transactional(transactionManager="transactionManager")
    public void deleteCategory(String id){if(!categories.existsById(id))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Category not found.");categories.deleteById(id);}
    @Transactional(transactionManager="transactionManager",readOnly=true)
    public List<HubResponse> hubs(boolean includeInactive,String city){List<FashionHubEntity> rows=includeInactive?hubs.findAllByOrderByCityAscNameAsc():hubs.findAllByActiveTrueOrderByCityAscNameAsc();return rows.stream().filter(h->!StringUtils.hasText(city)||h.getCity().equalsIgnoreCase(city.trim())).map(this::hubResponse).toList();}
    @Transactional(transactionManager="transactionManager",readOnly=true)
    public HubResponse hub(String id){return hubs.findById(id).filter(FashionHubEntity::isActive).map(this::hubResponse).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Fashion hub not found."));}
    @Transactional(transactionManager="transactionManager")
    public HubResponse saveHub(String id,HubRequest request){String key=(id==null||id.isBlank()?PublicIdGenerator.generateUniqueCode("hub",hubs::existsById):id.trim());String amenities=write(request.amenities()==null?List.of():request.amenities());String floors=write(request.floors()==null?List.of():request.floors());String points=write(request.meetingPoints()==null?List.of():request.meetingPoints());var found=hubs.findById(key);FashionHubEntity value;if(found.isPresent()){value=found.get();value.update(request.name().trim(),request.city().trim(),request.address().trim(),clean(request.imagePath()),clean(request.description()),clean(request.openingHours()),request.rating(),request.reviewCount(),request.fashionStoreCount(),request.totalStoreCount(),amenities,floors,points,request.latitude(),request.longitude(),request.active());}else{value=new FashionHubEntity(key,request.name().trim(),request.city().trim(),request.address().trim(),clean(request.imagePath()),clean(request.description()),clean(request.openingHours()),request.rating(),request.reviewCount(),request.fashionStoreCount(),request.totalStoreCount(),amenities,floors,points,request.latitude(),request.longitude(),request.active());}return hubResponse(hubs.save(value));}
    @Transactional(transactionManager="transactionManager")
    public void deleteHub(String id){if(!hubs.existsById(id))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Fashion hub not found.");hubs.deleteById(id);}
    private CategoryResponse categoryResponse(FashionCategoryEntity e){return new CategoryResponse(e.getId(),e.getName(),e.getSlug(),e.getDescription(),e.isActive(),e.getSortOrder(),e.getCreatedAt(),e.getUpdatedAt());}
    private HubResponse hubResponse(FashionHubEntity e){return new HubResponse(e.getId(),e.getName(),e.getCity(),e.getAddress(),e.getImagePath(),e.getDescription(),e.getOpeningHours(),e.getRating(),e.getReviewCount(),e.getFashionStoreCount(),e.getTotalStoreCount(),read(e.getAmenitiesJson(),STRING_LIST),read(e.getStoresJson(),FLOOR_LIST),read(e.getMeetingPointsJson(),STRING_LIST),e.getLatitude(),e.getLongitude(),e.isActive(),e.getCreatedAt(),e.getUpdatedAt());}
    private String write(Object value){try{return mapper.writeValueAsString(value);}catch(JacksonException ex){throw new IllegalStateException("Could not save fashion catalog details.",ex);}}
    private <T>T read(String value,TypeReference<T> type){try{return mapper.readValue(value,type);}catch(JacksonException ex){throw new IllegalStateException("Could not read fashion catalog details.",ex);}}
    private String clean(String s){return StringUtils.hasText(s)?s.trim():null;}
}

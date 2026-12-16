package com.zorevi.designer.dto;
import java.math.BigDecimal; import java.time.Instant; import java.util.UUID;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMin; import jakarta.validation.constraints.Min; import jakarta.validation.constraints.NotBlank; import jakarta.validation.constraints.NotNull; import jakarta.validation.constraints.Size;
public final class DesignerCatalogDtos {
 private DesignerCatalogDtos(){}
 public record ServiceRequest(@NotBlank @Size(max=180) String name,@Size(max=80) String categoryId,@NotBlank @Size(max=160) String categoryName,@Size(max=2000) String description,@NotNull @DecimalMin("0.00") BigDecimal price,@Min(1) int durationMinutes,boolean active){}
 public record ServiceResponse(UUID id,String name,String categoryId,String categoryName,String description,BigDecimal price,int durationMinutes,boolean active,Instant createdAt,Instant updatedAt){}
 public record AdminServiceResponse(UUID id,UUID designerId,String designerName,String name,String categoryId,String categoryName,String description,BigDecimal price,int durationMinutes,boolean active,Instant createdAt,Instant updatedAt){
  @JsonProperty("personalStylistId") public UUID personalStylistId(){return designerId;}
  @JsonProperty("personalStylistName") public String personalStylistName(){return designerName;}
 }
 public record PortfolioResponse(UUID id,String title,String categoryId,String categoryName,String description,String fileUrl,String originalFilename,String contentType,long fileSize,int displayOrder,Instant createdAt){}
}

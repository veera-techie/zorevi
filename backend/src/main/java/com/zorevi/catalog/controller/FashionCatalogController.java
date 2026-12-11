package com.zorevi.catalog.controller;

import java.util.List;
import com.zorevi.catalog.dto.FashionCatalogDtos.CategoryResponse;
import com.zorevi.catalog.dto.FashionCatalogDtos.HubResponse;
import com.zorevi.catalog.service.FashionCatalogService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/catalog")
public class FashionCatalogController {
    private final FashionCatalogService catalog;
    public FashionCatalogController(FashionCatalogService catalog){this.catalog=catalog;}
    @GetMapping("/categories") public List<CategoryResponse> categories(){return catalog.categories(false);}
    @GetMapping("/hubs") public List<HubResponse> hubs(@RequestParam(required=false) String city){return catalog.hubs(false,city);}
    @GetMapping("/hubs/{id}") public HubResponse hub(@org.springframework.web.bind.annotation.PathVariable String id){return catalog.hub(id);}
}

package com.zorevi.designer.service;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import com.zorevi.designer.dto.DesignerStoreLocationDtos.ReplaceStoreLocationsRequest;
import com.zorevi.designer.dto.DesignerStoreLocationDtos.StoreLocationRequest;
import com.zorevi.designer.repository.DesignerProfileRepository;
import com.zorevi.designer.repository.DesignerStoreLocationRepository;
import com.zorevi.user.entity.UserEntity;
import com.zorevi.user.entity.UserRole;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

class DesignerStoreLocationServiceTest {
    @Test
    void flushesDeletedLocationsBeforeReinsertingSameMallKeys() {
        UUID userId = UUID.randomUUID();
        UserEntity user = mock(UserEntity.class);
        when(user.getId()).thenReturn(userId);
        when(user.getRoles()).thenReturn(Set.of(UserRole.PERSONAL_STYLIST));

        DesignerStoreLocationRepository locations = mock(DesignerStoreLocationRepository.class);
        when(locations.saveAll(any())).thenReturn(List.of());
        DesignerProfileRepository profiles = mock(DesignerProfileRepository.class);
        when(profiles.existsById(userId)).thenReturn(true);
        DesignerStoreLocationService service = new DesignerStoreLocationService(locations, profiles);

        service.replace(user, new ReplaceStoreLocationsRequest(List.of(
                new StoreLocationRequest("gvk-one-mall", "GVK One Mall", "Banjara Hills", "Hyderabad", 5, null))));

        InOrder order = inOrder(locations);
        order.verify(locations).deleteAllByUserId(userId);
        order.verify(locations).flush();
        order.verify(locations).saveAll(any());
    }
}

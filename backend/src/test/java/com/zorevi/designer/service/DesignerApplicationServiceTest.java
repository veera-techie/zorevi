package com.zorevi.designer.service;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.zorevi.designer.repository.DesignerApplicationAccountLinkRepository;
import com.zorevi.designer.repository.DesignerApplicationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;

class DesignerApplicationServiceTest {
    @Test
    void newApplicationIdUsesTenCharacterSuffixAndRetriesOnCollision() {
        DesignerApplicationRepository repository = mock(DesignerApplicationRepository.class);
        when(repository.existsById(anyString())).thenReturn(true, false);

        DesignerApplicationService service = new DesignerApplicationService(
                repository,
                mock(DesignerApplicationAccountLinkRepository.class),
                mock(DesignerApplicationFileStorage.class),
                JsonMapper.builder().build(),
                mock(JdbcTemplate.class));

        String applicationId = service.newApplicationId();

        assertTrue(applicationId.matches("^DSN-[A-HJ-NP-Z]{5}[1-9]{5}$"));
        verify(repository, times(2)).existsById(anyString());
    }
}

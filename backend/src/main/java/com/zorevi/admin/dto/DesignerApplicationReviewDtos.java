package com.zorevi.admin.dto;

import java.time.Instant;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.zorevi.designer.dto.DesignerApplicationResponse;
import com.zorevi.designer.dto.StoredApplicationFile;
import java.util.List;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class DesignerApplicationReviewDtos {
    private DesignerApplicationReviewDtos() {}

    public record ReviewRequest(@NotBlank String decision, @Size(max = 2000) String note) {}
    public record ApplicationItem(DesignerApplicationResponse application, boolean linkedToAccount,
                                  List<StoredApplicationFile> documents) {}
    public record ReviewResponse(String applicationId, String status, boolean designerSignInEnabled, Instant reviewedAt) {
        @JsonProperty("personalStylistSignInEnabled")
        public boolean personalStylistSignInEnabled() {
            return designerSignInEnabled;
        }
    }
}

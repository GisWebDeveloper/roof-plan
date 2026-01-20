package com.shatyr.dto;

import com.shatyr.entity.ProjectItem;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Project item response DTO")
public record ProjectItemResponse(
    @Schema(description = "Project item ID", example = "1")
    Long id,
    @Schema(description = "Project ID", example = "1")
    Long projectId,
    @Schema(description = "Item name", example = "Item 1")
    String name,
    @Schema(description = "Item data (JSON)", example = "{\"key\": \"value\"}")
    String data,
    @Schema(description = "Creation date")
    LocalDateTime createDate,
    @Schema(description = "Update date")
    LocalDateTime updateDate
) {
    public static ProjectItemResponse from(ProjectItem item) {
        return new ProjectItemResponse(
            item.getId(),
            item.getProject().getId(),
            item.getName(),
            item.getData(),
            item.getCreateDate(),
            item.getUpdateDate()
        );
    }
}

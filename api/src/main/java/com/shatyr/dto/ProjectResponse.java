package com.shatyr.dto;

import com.shatyr.entity.Project;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Project response DTO")
public record ProjectResponse(
    @Schema(description = "Project ID", example = "1")
    Long id,
    @Schema(description = "Project name", example = "My Project")
    String name,
    @Schema(description = "User ID (creator)", example = "1")
    Long userId,
    @Schema(description = "User name (creator)", example = "John Doe")
    String userName,
    @Schema(description = "Company ID", example = "1")
    Long companyId,
    @Schema(description = "Company name", example = "Acme Corp")
    String companyName,
    @Schema(description = "Creation date")
    LocalDateTime createDate
) {
    public static ProjectResponse from(Project project) {
        return new ProjectResponse(
            project.getId(),
            project.getName(),
            project.getUser().getId(),
            project.getUser().getName(),
            project.getCompany().getId(),
            project.getCompany().getName(),
            project.getCreateDate()
        );
    }
}

package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Update project request DTO")
public record UpdateProjectRequest(
    @Schema(description = "Project name", example = "Updated Project", required = true)
    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    String name
) {}

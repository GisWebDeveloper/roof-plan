package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Create project item request DTO")
public record CreateProjectItemRequest(
    @Schema(description = "Item name", example = "Item 1", required = true)
    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    String name,
    @Schema(description = "Item data (JSON string)", example = "{\"key\": \"value\"}")
    String data
) {}

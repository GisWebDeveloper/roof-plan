package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Запрос на обновление собственного профиля")
public record UpdateUserRequest(
        @NotBlank(message = "Name is required")
        @Schema(description = "Новое имя пользователя", example = "Иван Петров", required = true)
        String name,
        @Schema(description = "Новый пароль (опционально, если не указан - не обновляется)", example = "newPassword123")
        String password
) {}

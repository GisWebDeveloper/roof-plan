package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

import java.util.Set;

@Schema(description = "Запрос на обновление пользователя администратором или владельцем")
public record UpdateUserByAdminRequest(
        @NotBlank(message = "Name is required")
        @Schema(description = "Имя пользователя", example = "Иван Иванов", required = true)
        String name,
        @NotBlank(message = "Email is required")
        @Schema(description = "Email пользователя", example = "ivan@example.com", required = true)
        String email,
        @NotBlank(message = "Phone is required")
        @Schema(description = "Телефон пользователя", example = "+7 777 123 4567", required = true)
        String phone,
        @Schema(description = "Новый пароль (опционально)", example = "newPassword123")
        String password,
        @Schema(description = "Заблокирован ли пользователь", example = "false")
        Boolean blocked,
        @Schema(description = "ID ролей пользователя (только для ADMIN)", example = "[1, 2]")
        Set<Long> roleIds
) {}

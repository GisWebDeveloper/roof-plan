package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Запрос на аутентификацию")
public record AuthRequest(
        @NotBlank(message = "Login is required")
        @Schema(description = "Логин пользователя (email или phone)", example = "user@example.com", required = true)
        String login,
        @NotBlank(message = "Password is required")
        @Schema(description = "Пароль пользователя", example = "password123", required = true)
        String password
) {}

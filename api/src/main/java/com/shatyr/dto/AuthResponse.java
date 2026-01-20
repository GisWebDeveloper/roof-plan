package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.Set;

@Schema(description = "Ответ с токеном авторизации и информацией о пользователе")
public record AuthResponse(
        @Schema(description = "JWT токен для авторизации", example = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")
        String token,
        @Schema(description = "ID пользователя", example = "1")
        Long id,
        @Schema(description = "Имя пользователя", example = "Иван Иванов")
        String name,
        @Schema(description = "Email пользователя", example = "ivan@example.com")
        String email,
        @Schema(description = "Телефон пользователя", example = "+7 777 123 4567")
        String phone,
        @Schema(description = "ID компании", example = "1")
        Long companyId,
        @Schema(description = "Название компании", example = "ООО Рога и Копыта")
        String companyName,
        @Schema(description = "Роли пользователя", example = "[\"USER\"]")
        Set<String> roles
) {}

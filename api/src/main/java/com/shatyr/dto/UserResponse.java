package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.Set;

@Schema(description = "Информация о пользователе")
public record UserResponse(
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
        @Schema(description = "Заблокирован ли пользователь", example = "false")
        Boolean blocked,
        @Schema(description = "Роли пользователя", example = "[\"USER\", \"OWNER\"]")
        Set<String> roles
) {}

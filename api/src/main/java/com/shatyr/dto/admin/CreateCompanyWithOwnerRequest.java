package com.shatyr.dto.admin;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Создать компанию и OWNER пользователя (делает ADMIN)")
public record CreateCompanyWithOwnerRequest(
        @NotBlank
        @Schema(description = "Название компании", example = "ООО Рога и Копыта", required = true)
        String companyName,
        @NotBlank
        @Schema(description = "Адрес компании", example = "г. Алматы, ул. Абая 10", required = true)
        String companyAddress,
        @NotBlank
        @Schema(description = "Имя владельца", example = "Иван Иванов", required = true)
        String ownerName,
        @NotBlank
        @Email
        @Schema(description = "Email владельца", example = "owner@company.com", required = true)
        String ownerEmail,
        @NotBlank
        @Schema(description = "Телефон владельца", example = "+7 777 123 4567", required = true)
        String ownerPhone,
        @NotBlank
        @Schema(description = "Пароль владельца", example = "StrongPassword123", required = true)
        String ownerPassword
) {}


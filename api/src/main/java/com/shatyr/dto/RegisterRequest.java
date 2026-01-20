package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Запрос на регистрацию нового пользователя")
public record RegisterRequest(
        @NotBlank(message = "Name is required")
        @Schema(description = "Имя пользователя", example = "Иван Иванов", required = true)
        String name,
        @NotBlank(message = "Email is required")
        @Email(message = "Email should be valid")
        @Schema(description = "Email пользователя", example = "ivan@example.com", required = true)
        String email,
        @NotBlank(message = "Phone is required")
        @Schema(description = "Телефон пользователя", example = "+7 777 123 4567", required = true)
        String phone,
        @NotBlank(message = "Password is required")
        @Schema(description = "Пароль пользователя", example = "securePassword123", required = true)
        String password,
        @NotBlank(message = "Company name is required")
        @Schema(description = "Название компании", example = "ООО Рога и Копыта", required = true)
        String companyName,
        @NotBlank(message = "Company address is required")
        @Schema(description = "Адрес компании", example = "г. Москва, ул. Ленина, д. 1", required = true)
        String companyAddress
) {}

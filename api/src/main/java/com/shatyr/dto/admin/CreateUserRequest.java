package com.shatyr.dto.admin;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Schema(description = "Создать пользователя в компании (делает ADMIN)")
public record CreateUserRequest(
        @NotNull
        @Schema(description = "ID компании", example = "1", required = true)
        Long companyId,
        @NotBlank
        @Schema(description = "Имя пользователя", example = "Пётр Петров", required = true)
        String name,
        @NotBlank
        @Email
        @Schema(description = "Email пользователя", example = "user@company.com", required = true)
        String email,
        @NotBlank
        @Schema(description = "Телефон пользователя", example = "+7 700 111 2233", required = true)
        String phone,
        @NotBlank
        @Schema(description = "Пароль пользователя", example = "UserPassword123", required = true)
        String password,
        @Schema(description = "ID ролей пользователя", example = "[1, 2]")
        java.util.List<Long> roleIds
) {}


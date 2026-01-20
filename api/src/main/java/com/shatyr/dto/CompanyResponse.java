package com.shatyr.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Информация о компании")
public record CompanyResponse(
        @Schema(description = "ID компании", example = "1")
        Long id,
        @Schema(description = "Название компании", example = "ООО Рога и Копыта")
        String name,
        @Schema(description = "Адрес компании", example = "г. Москва, ул. Ленина, д. 1")
        String address
) {}

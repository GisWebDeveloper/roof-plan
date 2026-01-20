package com.shatyr.controller;

import com.shatyr.dto.CompanyResponse;
import com.shatyr.entity.Company;
import com.shatyr.service.CompanyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/companies")
@Tag(name = "Компании", description = "API для управления компаниями (только для ADMIN)")
@SecurityRequirement(name = "bearerAuth")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Получить компании (постранично)", description = "Возвращает компании постранично. Доступно только для ADMIN. Параметры: page, size, sort")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Список компаний получен"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Page<CompanyResponse>> getAllCompanies(
            @PageableDefault(size = 10) Pageable pageable
    ) {
        Page<CompanyResponse> companies = companyService.findAll(pageable).map(this::toCompanyResponse);
        return ResponseEntity.ok(companies);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Получить компанию по ID", description = "Возвращает информацию о компании по её ID. Доступно только для ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Компания найдена",
                    content = @Content(schema = @Schema(implementation = CompanyResponse.class))),
            @ApiResponse(responseCode = "404", description = "Компания не найдена"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<CompanyResponse> getCompanyById(@PathVariable Long id) {
        Company company = companyService.findById(id)
                .orElseThrow(() -> new RuntimeException("Company not found"));
        return ResponseEntity.ok(toCompanyResponse(company));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Обновить компанию", description = "Обновляет информацию о компании. Доступно только для ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Компания успешно обновлена",
                    content = @Content(schema = @Schema(implementation = CompanyResponse.class))),
            @ApiResponse(responseCode = "404", description = "Компания не найдена"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<CompanyResponse> updateCompany(
            @PathVariable Long id,
            @RequestParam String name,
            @RequestParam String address) {
        Company company = companyService.update(id, name, address);
        return ResponseEntity.ok(toCompanyResponse(company));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Удалить компанию", description = "Удаляет компанию из системы. Доступно только для ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Компания успешно удалена"),
            @ApiResponse(responseCode = "404", description = "Компания не найдена"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Void> deleteCompany(@PathVariable Long id) {
        companyService.delete(id);
        return ResponseEntity.noContent().build();
    }

    private CompanyResponse toCompanyResponse(Company company) {
        return new CompanyResponse(company.getId(), company.getName(), company.getAddress());
    }
}

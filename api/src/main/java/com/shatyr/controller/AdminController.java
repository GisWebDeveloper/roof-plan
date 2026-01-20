package com.shatyr.controller;

import com.shatyr.dto.CompanyResponse;
import com.shatyr.dto.UserResponse;
import com.shatyr.dto.admin.CreateCompanyWithOwnerRequest;
import com.shatyr.dto.admin.CreateUserRequest;
import com.shatyr.entity.Company;
import com.shatyr.entity.Role;
import com.shatyr.entity.User;
import com.shatyr.service.CompanyService;
import com.shatyr.service.RoleService;
import com.shatyr.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Администрирование", description = "ADMIN endpoints для создания компаний и пользователей")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final CompanyService companyService;
    private final UserService userService;
    private final RoleService roleService;
    private final PasswordEncoder passwordEncoder;

    public AdminController(
            CompanyService companyService,
            UserService userService,
            RoleService roleService,
            PasswordEncoder passwordEncoder
    ) {
        this.companyService = companyService;
        this.userService = userService;
        this.roleService = roleService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/companies")
    @Operation(summary = "Создать компанию + OWNER", description = "Создаёт компанию и пользователя с ролью OWNER. Саморегистрация выключена.")
    @ApiResponse(responseCode = "200", description = "Создано")
    public ResponseEntity<UserResponse> createCompanyWithOwner(@Valid @RequestBody CreateCompanyWithOwnerRequest request) {
        if (userService.existsByEmail(request.ownerEmail())) {
            throw new RuntimeException("User with email already exists: " + request.ownerEmail());
        }
        if (userService.existsByPhone(request.ownerPhone())) {
            throw new RuntimeException("User with phone already exists: " + request.ownerPhone());
        }

        Company company = companyService.create(new Company(null, request.companyName(), request.companyAddress()));

        Role ownerRole = roleService.findByName(Role.RoleType.OWNER)
                .orElseThrow(() -> new RuntimeException("Role OWNER not found"));

        User owner = new User(
                null,
                request.ownerName(),
                request.ownerEmail(),
                request.ownerPhone(),
                passwordEncoder.encode(request.ownerPassword()),
                false,
                company,
                new HashSet<>(Set.of(ownerRole))
        );

        owner = userService.save(owner);
        return ResponseEntity.ok(userService.toUserResponse(owner));
    }

    @PostMapping("/companies/simple")
    @Operation(summary = "Создать компанию (без владельца)", description = "Создаёт только компанию без пользователя. Для использования при создании пользователя с новой компанией.")
    @ApiResponse(responseCode = "200", description = "Компания создана")
    public ResponseEntity<CompanyResponse> createCompanySimple(
            @RequestParam String name,
            @RequestParam String address) {
        Company company = companyService.create(new Company(null, name, address));
        return ResponseEntity.ok(new CompanyResponse(company.getId(), company.getName(), company.getAddress()));
    }

    @PostMapping("/users")
    @Operation(summary = "Создать пользователя (USER) в компании", description = "Создаёт обычного пользователя в указанной компании")
    @ApiResponse(responseCode = "200", description = "Создано")
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody CreateUserRequest request) {
        if (userService.existsByEmail(request.email())) {
            throw new RuntimeException("User with email already exists: " + request.email());
        }
        if (userService.existsByPhone(request.phone())) {
            throw new RuntimeException("User with phone already exists: " + request.phone());
        }

        Company company = companyService.findById(request.companyId())
                .orElseThrow(() -> new RuntimeException("Company not found: " + request.companyId()));

        Set<Role> roles;
        if (request.roleIds() != null && !request.roleIds().isEmpty()) {
            // Используем указанные роли
            roles = request.roleIds().stream()
                    .map(roleId -> roleService.findById(roleId)
                            .orElseThrow(() -> new RuntimeException("Role not found: " + roleId)))
                    .collect(Collectors.toSet());
        } else {
            // По умолчанию роль USER
            Role userRole = roleService.findByName(Role.RoleType.USER)
                    .orElseThrow(() -> new RuntimeException("Role USER not found"));
            roles = new HashSet<>(Set.of(userRole));
        }

        User user = new User(
                null,
                request.name(),
                request.email(),
                request.phone(),
                passwordEncoder.encode(request.password()),
                false,
                company,
                roles
        );

        user = userService.save(user);
        return ResponseEntity.ok(userService.toUserResponse(user));
    }
}


package com.shatyr.controller;

import com.shatyr.dto.UpdateUserByAdminRequest;
import com.shatyr.dto.UpdateUserRequest;
import com.shatyr.dto.UserResponse;
import com.shatyr.entity.Role;
import com.shatyr.entity.User;
import com.shatyr.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Пользователи", description = "API для управления пользователями")
@SecurityRequirement(name = "bearerAuth")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Получить текущего пользователя", description = "Возвращает информацию о текущем аутентифицированном пользователе")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Успешно получен",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "401", description = "Не авторизован")
    })
    public ResponseEntity<UserResponse> getCurrentUser(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        return ResponseEntity.ok(userService.toUserResponse(user));
    }

    @PutMapping("/me")
    @Operation(summary = "Обновить свой профиль", description = "Позволяет пользователю изменить свое имя и пароль")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Профиль успешно обновлен",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "400", description = "Неверные данные запроса"),
            @ApiResponse(responseCode = "401", description = "Не авторизован")
    })
    public ResponseEntity<UserResponse> updateOwnProfile(
            @Valid @RequestBody UpdateUserRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        User updatedUser = userService.updateOwnProfile(currentUser, request);
        return ResponseEntity.ok(userService.toUserResponse(updatedUser));
    }

    @GetMapping
    @PreAuthorize("hasRole('OWNER') or hasRole('ADMIN')")
    @Operation(summary = "Получить пользователей (постранично)", description = "Возвращает пользователей постранично. OWNER видит только пользователей своей компании. ADMIN видит всех. Параметры: page, size, sort")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Список пользователей получен"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Page<UserResponse>> getAllUsers(
            @PageableDefault(size = 10) Pageable pageable,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String email,
            @RequestParam(required = false, name = "companyName") String companyName,
            @RequestParam(required = false, defaultValue = "AND") String mode,
            Authentication authentication
    ) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Для OWNER автоматически применяем фильтр по его компании
        String effectiveCompanyName = companyName;
        if (currentUser.hasRole(Role.RoleType.OWNER) && !currentUser.hasRole(Role.RoleType.ADMIN)) {
            effectiveCompanyName = currentUser.getCompany().getName();
        }
        
        Page<UserResponse> users = userService.findAll(pageable, name, email, effectiveCompanyName, mode)
                .map(userService::toUserResponse);
        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('OWNER') or hasRole('ADMIN')")
    @Operation(summary = "Получить пользователя по ID", description = "Возвращает информацию о пользователе по его ID. OWNER может видеть только пользователей своей компании. Доступно для OWNER и ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Пользователь найден",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<UserResponse> getUserById(
            @PathVariable Long id,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        User user = userService.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Для OWNER проверяем, что пользователь из его компании
        if (currentUser.hasRole(Role.RoleType.OWNER) && !currentUser.hasRole(Role.RoleType.ADMIN)) {
            if (!user.getCompany().getId().equals(currentUser.getCompany().getId())) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).build();
            }
        }
        
        return ResponseEntity.ok(userService.toUserResponse(user));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('OWNER') or hasRole('ADMIN')")
    @Operation(summary = "Обновить пользователя", description = "Обновляет информацию о пользователе. OWNER может обновлять без изменения ролей, ADMIN может изменять все, включая роли")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Пользователь успешно обновлен",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "400", description = "Неверные данные запроса"),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserByAdminRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        User updatedUser;
        
        if (currentUser.hasRole(Role.RoleType.ADMIN)) {
            updatedUser = userService.updateByAdmin(id, request);
        } else if (currentUser.hasRole(Role.RoleType.OWNER)) {
            // OWNER не может менять роли
            UpdateUserByAdminRequest ownerRequest = new UpdateUserByAdminRequest(
                    request.name(),
                    request.email(),
                    request.phone(),
                    request.password(),
                    request.blocked(),
                    null
            );
            User user = userService.findById(id)
                    .orElseThrow(() -> new RuntimeException("User not found"));
            
            // OWNER может обновлять только пользователей своей компании
            if (!user.getCompany().getId().equals(currentUser.getCompany().getId())) {
                throw new RuntimeException("Access denied: User is not from your company");
            }
            
            updatedUser = userService.updateByOwner(user, ownerRequest);
        } else {
            throw new RuntimeException("Access denied");
        }
        
        return ResponseEntity.ok(userService.toUserResponse(updatedUser));
    }

    @PutMapping("/{id}/block")
    @PreAuthorize("hasRole('OWNER') or hasRole('ADMIN')")
    @Operation(summary = "Заблокировать пользователя", description = "Блокирует пользователя. OWNER может блокировать только пользователей своей компании. Доступно для OWNER и ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Пользователь заблокирован",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<UserResponse> blockUser(
            @PathVariable Long id,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        User user = userService.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Для OWNER проверяем, что пользователь из его компании
        if (currentUser.hasRole(Role.RoleType.OWNER) && !currentUser.hasRole(Role.RoleType.ADMIN)) {
            if (!user.getCompany().getId().equals(currentUser.getCompany().getId())) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).build();
            }
        }
        
        user.setBlocked(true);
        user = userService.save(user);
        return ResponseEntity.ok(userService.toUserResponse(user));
    }

    @PutMapping("/{id}/unblock")
    @PreAuthorize("hasRole('OWNER') or hasRole('ADMIN')")
    @Operation(summary = "Разблокировать пользователя", description = "Разблокирует пользователя. OWNER может разблокировать только пользователей своей компании. Доступно для OWNER и ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Пользователь разблокирован",
                    content = @Content(schema = @Schema(implementation = UserResponse.class))),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<UserResponse> unblockUser(
            @PathVariable Long id,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        User user = userService.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        // Для OWNER проверяем, что пользователь из его компании
        if (currentUser.hasRole(Role.RoleType.OWNER) && !currentUser.hasRole(Role.RoleType.ADMIN)) {
            if (!user.getCompany().getId().equals(currentUser.getCompany().getId())) {
                return ResponseEntity.status(org.springframework.http.HttpStatus.FORBIDDEN).build();
            }
        }
        
        user.setBlocked(false);
        user = userService.save(user);
        return ResponseEntity.ok(userService.toUserResponse(user));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Удалить пользователя", description = "Удаляет пользователя из системы. Доступно только для ADMIN")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Пользователь успешно удален"),
            @ApiResponse(responseCode = "404", description = "Пользователь не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }
}

package com.shatyr.controller;

import com.shatyr.dto.*;
import com.shatyr.entity.ProjectItem;
import com.shatyr.entity.Role;
import com.shatyr.entity.User;
import com.shatyr.service.ProjectItemService;
import com.shatyr.service.ProjectService;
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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/projects")
@Tag(name = "Проекты", description = "API для управления проектами и элементами проектов")
@SecurityRequirement(name = "bearerAuth")
public class ProjectsController {

    private final ProjectService projectService;
    private final ProjectItemService projectItemService;

    public ProjectsController(ProjectService projectService, ProjectItemService projectItemService) {
        this.projectService = projectService;
        this.projectItemService = projectItemService;
    }

    // ========== PROJECTS CRUD ==========

    @GetMapping
    @Operation(summary = "Получить проекты", description = "Возвращает проекты в зависимости от роли: USER - только свои, OWNER - своей компании, ADMIN - все")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Список проектов получен"),
            @ApiResponse(responseCode = "401", description = "Не авторизован")
    })
    public ResponseEntity<Page<ProjectResponse>> getProjects(
            @PageableDefault(size = 10) Pageable pageable,
            @RequestParam(required = false) Long companyId,
            @RequestParam(required = false) Long userId,
            Authentication authentication) {
        
        User currentUser = (User) authentication.getPrincipal();
        Page<ProjectResponse> projects;

        if (currentUser.hasRole(Role.RoleType.ADMIN)) {
            // ADMIN: все проекты, можно фильтровать по companyId
            if (companyId != null) {
                projects = projectService.findAllForCompany(companyId, pageable);
            } else {
                projects = projectService.findAll(pageable);
            }
        } else if (currentUser.hasRole(Role.RoleType.OWNER)) {
            // OWNER: проекты своей компании, можно фильтровать по userId
            Long userCompanyId = currentUser.getCompany().getId();
            if (userId != null) {
                projects = projectService.findAllForCompanyAndUser(userCompanyId, userId, pageable);
            } else {
                projects = projectService.findAllForCompany(userCompanyId, pageable);
            }
        } else {
            // USER: только свои проекты
            projects = projectService.findAllForUser(currentUser.getId(), pageable);
        }

        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Получить проект по ID", description = "Возвращает проект по ID, если пользователь имеет к нему доступ")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Проект найден"),
            @ApiResponse(responseCode = "404", description = "Проект не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<ProjectResponse> getProject(@PathVariable Long id, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        ProjectResponse project = projectService.findById(id)
                .orElse(null);
        
        if (project == null) {
            return ResponseEntity.notFound().build();
        }
        
        // Проверка доступа
        if (currentUser.hasRole(Role.RoleType.ADMIN)) {
            return ResponseEntity.ok(project);
        } else if (currentUser.hasRole(Role.RoleType.OWNER)) {
            if (projectService.belongsToCompany(id, currentUser.getCompany().getId())) {
                return ResponseEntity.ok(project);
            } else {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        } else {
            if (projectService.belongsToUser(id, currentUser.getId())) {
                return ResponseEntity.ok(project);
            } else {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }
    }

    @PostMapping
    @Operation(summary = "Создать проект", description = "Создает новый проект. Проект автоматически привязывается к компании пользователя")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Проект создан"),
            @ApiResponse(responseCode = "400", description = "Неверные данные запроса")
    })
    public ResponseEntity<ProjectResponse> createProject(
            @Valid @RequestBody CreateProjectRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProjectResponse project = projectService.create(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(project);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Обновить проект", description = "Обновляет проект. USER может обновить только свои проекты, OWNER - проекты своей компании, ADMIN - любые")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Проект обновлен"),
            @ApiResponse(responseCode = "404", description = "Проект не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody UpdateProjectRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа
        if (currentUser.hasRole(Role.RoleType.ADMIN)) {
            // ADMIN может обновить любой проект
        } else if (currentUser.hasRole(Role.RoleType.OWNER)) {
            if (!projectService.belongsToCompany(id, currentUser.getCompany().getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        } else {
            if (!projectService.belongsToUser(id, currentUser.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }
        
        ProjectResponse updated = projectService.update(id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Удалить проект", description = "Удаляет проект. USER может удалить только свои проекты, OWNER - проекты своей компании, ADMIN - любые")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Проект удален"),
            @ApiResponse(responseCode = "404", description = "Проект не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Void> deleteProject(@PathVariable Long id, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа
        if (currentUser.hasRole(Role.RoleType.ADMIN)) {
            // ADMIN может удалить любой проект
        } else if (currentUser.hasRole(Role.RoleType.OWNER)) {
            if (!projectService.belongsToCompany(id, currentUser.getCompany().getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        } else {
            if (!projectService.belongsToUser(id, currentUser.getId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        }
        
        projectService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ========== PROJECT ITEMS CRUD ==========

    @GetMapping("/{projectId}/items")
    @Operation(summary = "Получить элементы проекта", description = "Возвращает элементы проекта, если пользователь имеет доступ к проекту")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Элементы проекта получены"),
            @ApiResponse(responseCode = "404", description = "Проект не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Page<ProjectItemResponse>> getProjectItems(
            @PathVariable Long projectId,
            @PageableDefault(size = 10) Pageable pageable,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа к проекту
        if (!hasAccessToProject(projectId, currentUser)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        
        return ResponseEntity.ok(projectItemService.findAllByProjectId(projectId, pageable));
    }

    @GetMapping("/{projectId}/items/{itemId}")
    @Operation(summary = "Получить элемент проекта по ID", description = "Возвращает элемент проекта по ID, если пользователь имеет доступ к проекту")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Элемент найден"),
            @ApiResponse(responseCode = "404", description = "Элемент не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<ProjectItemResponse> getProjectItem(
            @PathVariable Long projectId,
            @PathVariable Long itemId,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа к проекту
        if (!hasAccessToProject(projectId, currentUser)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        
        return projectItemService.findById(itemId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{projectId}/items")
    @Operation(summary = "Создать элемент проекта", description = "Создает новый элемент проекта, если пользователь имеет доступ к проекту")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Элемент создан"),
            @ApiResponse(responseCode = "404", description = "Проект не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<ProjectItemResponse> createProjectItem(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateProjectItemRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа к проекту
        if (!hasAccessToProject(projectId, currentUser)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        
        ProjectItemResponse item = projectItemService.create(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(item);
    }

    @PutMapping("/{projectId}/items/{itemId}")
    @Operation(summary = "Обновить элемент проекта", description = "Обновляет элемент проекта, если пользователь имеет доступ к проекту")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Элемент обновлен"),
            @ApiResponse(responseCode = "404", description = "Элемент не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<ProjectItemResponse> updateProjectItem(
            @PathVariable Long projectId,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateProjectItemRequest request,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа к проекту
        if (!hasAccessToProject(projectId, currentUser)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        
        // Проверка что элемент принадлежит проекту
        ProjectItem item = projectItemService.findEntityById(itemId).orElse(null);
        if (item == null) {
            return ResponseEntity.notFound().build();
        }
        
        if (!item.getProject().getId().equals(projectId)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
        
        ProjectItemResponse updated = projectItemService.update(itemId, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{projectId}/items/{itemId}")
    @Operation(summary = "Удалить элемент проекта", description = "Удаляет элемент проекта, если пользователь имеет доступ к проекту")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Элемент удален"),
            @ApiResponse(responseCode = "404", description = "Элемент не найден"),
            @ApiResponse(responseCode = "403", description = "Доступ запрещен")
    })
    public ResponseEntity<Void> deleteProjectItem(
            @PathVariable Long projectId,
            @PathVariable Long itemId,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        
        // Проверка доступа к проекту
        if (!hasAccessToProject(projectId, currentUser)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        
        // Проверка что элемент принадлежит проекту
        boolean itemExists = projectItemService.findEntityById(itemId)
                .map(item -> item.getProject().getId().equals(projectId))
                .orElse(false);
        
        if (!itemExists) {
            return ResponseEntity.notFound().build();
        }
        
        projectItemService.delete(itemId);
        return ResponseEntity.noContent().build();
    }

    // Helper method to check access to project
    private boolean hasAccessToProject(Long projectId, User user) {
        if (user.hasRole(Role.RoleType.ADMIN)) {
            return projectService.findEntityById(projectId).isPresent();
        } else if (user.hasRole(Role.RoleType.OWNER)) {
            return projectService.belongsToCompany(projectId, user.getCompany().getId());
        } else {
            return projectService.belongsToUser(projectId, user.getId());
        }
    }
}

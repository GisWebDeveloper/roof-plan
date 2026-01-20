package com.shatyr.service;

import com.shatyr.dto.CreateProjectRequest;
import com.shatyr.dto.ProjectResponse;
import com.shatyr.dto.UpdateProjectRequest;
import com.shatyr.entity.Project;
import com.shatyr.entity.User;
import com.shatyr.repository.ProjectRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserService userService;
    private final CompanyService companyService;

    public ProjectService(ProjectRepository projectRepository, UserService userService, CompanyService companyService) {
        this.projectRepository = projectRepository;
        this.userService = userService;
        this.companyService = companyService;
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> findAllForUser(Long userId, Pageable pageable) {
        return projectRepository.findByUserId(userId, pageable)
                .map(ProjectResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> findAllForCompany(Long companyId, Pageable pageable) {
        return projectRepository.findByCompanyId(companyId, pageable)
                .map(ProjectResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> findAllForCompanyAndUser(Long companyId, Long userId, Pageable pageable) {
        return projectRepository.findByCompanyIdAndUserId(companyId, userId, pageable)
                .map(ProjectResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> findAll(Pageable pageable) {
        return projectRepository.findAll(pageable)
                .map(ProjectResponse::from);
    }

    @Transactional(readOnly = true)
    public Optional<ProjectResponse> findById(Long id) {
        return projectRepository.findById(id)
                .map(ProjectResponse::from);
    }

    @Transactional(readOnly = true)
    public Optional<Project> findEntityById(Long id) {
        return projectRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public boolean belongsToUser(Long projectId, Long userId) {
        return projectRepository.findById(projectId)
                .map(project -> project.getUser().getId().equals(userId))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public boolean belongsToCompany(Long projectId, Long companyId) {
        return projectRepository.findById(projectId)
                .map(project -> project.getCompany().getId().equals(companyId))
                .orElse(false);
    }

    @Transactional
    public ProjectResponse create(CreateProjectRequest request, User user) {
        Project project = new Project();
        project.setName(request.name());
        project.setUser(user);
        project.setCompany(user.getCompany());
        
        Project saved = projectRepository.save(project);
        return ProjectResponse.from(saved);
    }

    @Transactional
    public ProjectResponse update(Long id, UpdateProjectRequest request) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Project not found"));
        project.setName(request.name());
        Project updated = projectRepository.save(project);
        return ProjectResponse.from(updated);
    }

    @Transactional
    public void delete(Long id) {
        projectRepository.deleteById(id);
    }
}

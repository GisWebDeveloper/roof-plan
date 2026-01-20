package com.shatyr.service;

import com.shatyr.dto.CreateProjectItemRequest;
import com.shatyr.dto.ProjectItemResponse;
import com.shatyr.dto.UpdateProjectItemRequest;
import com.shatyr.entity.Project;
import com.shatyr.entity.ProjectItem;
import com.shatyr.repository.ProjectItemRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ProjectItemService {

    private final ProjectItemRepository projectItemRepository;
    private final ProjectService projectService;

    public ProjectItemService(ProjectItemRepository projectItemRepository, ProjectService projectService) {
        this.projectItemRepository = projectItemRepository;
        this.projectService = projectService;
    }

    @Transactional(readOnly = true)
    public Page<ProjectItemResponse> findAllByProjectId(Long projectId, Pageable pageable) {
        return projectItemRepository.findByProjectId(projectId, pageable)
                .map(ProjectItemResponse::from);
    }

    @Transactional(readOnly = true)
    public Optional<ProjectItemResponse> findById(Long id) {
        return projectItemRepository.findById(id)
                .map(ProjectItemResponse::from);
    }

    @Transactional(readOnly = true)
    public Optional<ProjectItem> findEntityById(Long id) {
        return projectItemRepository.findById(id);
    }

    @Transactional
    public ProjectItemResponse create(Long projectId, CreateProjectItemRequest request) {
        Project project = projectService.findEntityById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found"));
        
        ProjectItem item = new ProjectItem();
        item.setProject(project);
        item.setName(request.name());
        item.setData(request.data());
        
        ProjectItem saved = projectItemRepository.save(item);
        return ProjectItemResponse.from(saved);
    }

    @Transactional
    public ProjectItemResponse update(Long id, UpdateProjectItemRequest request) {
        ProjectItem item = projectItemRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Project item not found"));
        item.setName(request.name());
        item.setData(request.data());
        ProjectItem updated = projectItemRepository.save(item);
        return ProjectItemResponse.from(updated);
    }

    @Transactional
    public void delete(Long id) {
        projectItemRepository.deleteById(id);
    }
}

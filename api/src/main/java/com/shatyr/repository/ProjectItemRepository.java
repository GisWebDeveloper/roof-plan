package com.shatyr.repository;

import com.shatyr.entity.ProjectItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectItemRepository extends JpaRepository<ProjectItem, Long> {
    Page<ProjectItem> findByProjectId(Long projectId, Pageable pageable);
    List<ProjectItem> findByProjectId(Long projectId);
    void deleteByProjectId(Long projectId);
}

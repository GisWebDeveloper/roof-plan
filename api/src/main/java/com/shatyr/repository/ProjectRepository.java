package com.shatyr.repository;

import com.shatyr.entity.Project;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long>, JpaSpecificationExecutor<Project> {
    Page<Project> findByUserId(Long userId, Pageable pageable);
    Page<Project> findByCompanyId(Long companyId, Pageable pageable);
    Page<Project> findByCompanyIdAndUserId(Long companyId, Long userId, Pageable pageable);
}

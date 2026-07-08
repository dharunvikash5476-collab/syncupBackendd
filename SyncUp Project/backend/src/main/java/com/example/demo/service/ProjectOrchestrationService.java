package com.example.demo.service;

import com.example.demo.model.TeamProject;
import com.example.demo.model.TeamTask;
import com.example.demo.repository.TeamProjectRepository;
import com.example.demo.repository.TeamTaskRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class ProjectOrchestrationService {

    private final TeamProjectRepository projRepo;
    private final TeamTaskRepository taskRepo;

    public ProjectOrchestrationService(TeamProjectRepository projRepo, TeamTaskRepository taskRepo) {
        this.projRepo = projRepo;
        this.taskRepo = taskRepo;
    }

    public TeamProject createProject(String name, String description, LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null) {
            throw new RuntimeException("Project must have a start and end date");
        }
        if (endDate.isBefore(startDate)) {
            throw new RuntimeException("Project end date cannot be before start date");
        }

        TeamProject project = TeamProject.builder()
                .name(name)
                .description(description)
                .startDate(startDate)
                .endDate(endDate)
                .status(TeamProject.ProjectStatus.PLANNING)
                .build();

        return projRepo.save(project);
    }

    public TeamProject updateProject(Long id, String name, String description, LocalDate startDate, LocalDate endDate) {
        TeamProject project = projRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        if (name != null)        project.setName(name);
        if (description != null) project.setDescription(description);
        if (startDate != null)   project.setStartDate(startDate);
        if (endDate != null)     project.setEndDate(endDate);

        // Re-validate dates
        if (project.getEndDate() != null && project.getStartDate() != null
                && project.getEndDate().isBefore(project.getStartDate())) {
            throw new RuntimeException("Project end date cannot be before start date");
        }

        return projRepo.save(project);
    }

    public void archiveProject(Long id) {
        TeamProject project = projRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Project not found"));
        project.setStatus(TeamProject.ProjectStatus.ARCHIVED);
        projRepo.save(project);
    }

    public List<TeamProject> getAllProjects() {
        return projRepo.findAll();
    }

    public List<TeamProject> getProjectsForUser(Long userId) {
        return projRepo.findProjectsByAssignedUser(userId);
    }

    public double calculateCompletionPercentage(Long projectId) {
        long total = taskRepo.countByProjectId(projectId);

        TeamProject project = projRepo.findById(projectId).orElse(null);
        if (project == null) return 0.0;

        if (total == 0) {
            if (project.getStatus() != TeamProject.ProjectStatus.ARCHIVED) {
                project.setStatus(TeamProject.ProjectStatus.PLANNING);
                projRepo.save(project);
            }
            return 0.0;
        }

        long done = taskRepo.countByProjectIdAndStatus(projectId, TeamTask.TaskStatus.DONE);
        double percentage = ((double) done / total) * 100;

        // Auto-update status (skip if ARCHIVED)
        if (project.getStatus() != TeamProject.ProjectStatus.ARCHIVED) {
            if (percentage >= 100) {
                project.setStatus(TeamProject.ProjectStatus.COMPLETED);
            } else if (done > 0 || total > 0) {
                project.setStatus(TeamProject.ProjectStatus.ACTIVE);
            }
            projRepo.save(project);
        }

        return percentage;
    }

    public TeamProject.ProjectStatus getProjectStatus(Long projectId) {
        return projRepo.findById(projectId)
                .map(TeamProject::getStatus)
                .orElse(TeamProject.ProjectStatus.PLANNING);
    }
}

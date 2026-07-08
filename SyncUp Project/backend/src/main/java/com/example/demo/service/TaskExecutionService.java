package com.example.demo.service;

import com.example.demo.model.SystemUser;
import com.example.demo.model.TeamProject;
import com.example.demo.model.TeamTask;
import com.example.demo.repository.TeamProjectRepository;
import com.example.demo.repository.TeamTaskRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class TaskExecutionService {

    private final TeamTaskRepository taskRepo;
    private final TeamProjectRepository projRepo;

    public TaskExecutionService(TeamTaskRepository taskRepo, TeamProjectRepository projRepo) {
        this.taskRepo = taskRepo;
        this.projRepo = projRepo;
    }

    public TeamTask createTask(Long projectId, String title, String description,
                               TeamTask.TaskPriority priority, LocalDate dueDate) {
        TeamProject project = projRepo.findById(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found"));

        if (project.getStatus() == TeamProject.ProjectStatus.ARCHIVED) {
            throw new RuntimeException("Cannot add tasks to an archived project");
        }

        if (dueDate != null && project.getStartDate() != null && dueDate.isBefore(project.getStartDate())) {
            throw new RuntimeException("Invalid start date for task: Due date cannot be earlier than project start date (" + project.getStartDate() + ")");
        }

        TeamTask task = TeamTask.builder()
                .project(project)
                .title(title)
                .description(description)
                .priority(priority)
                .status(TeamTask.TaskStatus.BACKLOG)
                .dueDate(dueDate)
                .build();

        return taskRepo.save(task);
    }

    public List<TeamTask> getTasksByProject(Long projectId) {
        return taskRepo.findByProjectId(projectId);
    }

    public List<TeamTask> getAllTasks() {
        return taskRepo.findAll();
    }

    public TeamTask updateStatus(Long taskId, TeamTask.TaskStatus newStatus, SystemUser user) {
        if (user.getRole() == SystemUser.UserRole.STAKEHOLDER) {
            throw new RuntimeException("Stakeholders have read-only access and cannot modify task statuses");
        }

        TeamTask task = taskRepo.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found"));

        if (newStatus == TeamTask.TaskStatus.BACKLOG && user.getRole() != SystemUser.UserRole.PROJECT_COORDINATOR) {
            throw new RuntimeException("Only Project Coordinators can revert tasks to Backlog");
        }

        // Sequential workflow enforcement for TEAM_MEMBER
        if (user.getRole() == SystemUser.UserRole.TEAM_MEMBER) {
            TeamTask.TaskStatus current = task.getStatus();
            if (newStatus == TeamTask.TaskStatus.DONE && current != TeamTask.TaskStatus.TESTING) {
                throw new RuntimeException("Task must be in TESTING before marking DONE");
            }
            if (newStatus == TeamTask.TaskStatus.TESTING && current != TeamTask.TaskStatus.IN_PROGRESS) {
                throw new RuntimeException("Task must be IN_PROGRESS before moving to TESTING");
            }
        }

        task.setStatus(newStatus);
        return taskRepo.save(task);
    }
}

package com.example.demo.controller;

import com.example.demo.model.SystemUser;
import com.example.demo.model.TeamTask;
import com.example.demo.service.TaskExecutionService;
import com.example.demo.service.TeamOrchestrationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final TaskExecutionService taskService;
    private final TeamOrchestrationService orchestrationService;

    public TaskController(TaskExecutionService taskService, TeamOrchestrationService orchestrationService) {
        this.taskService = taskService;
        this.orchestrationService = orchestrationService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<TeamTask> createTask(@RequestBody Map<String, String> body) {
        Long projectId  = Long.parseLong(body.get("projectId"));
        String title    = body.get("title");
        String desc     = body.get("description");
        TeamTask.TaskPriority priority = TeamTask.TaskPriority.valueOf(body.get("priority"));
        LocalDate dueDate = body.get("dueDate") != null ? LocalDate.parse(body.get("dueDate")) : null;

        TeamTask task = taskService.createTask(projectId, title, desc, priority, dueDate);
        return ResponseEntity.ok(task);
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<TeamTask>> getTasksByProject(@PathVariable Long projectId) {
        return ResponseEntity.ok(taskService.getTasksByProject(projectId));
    }

    @GetMapping
    public ResponseEntity<List<TeamTask>> getAllTasks() {
        return ResponseEntity.ok(taskService.getAllTasks());
    }

    @PatchMapping("/{taskId}/status")
    public ResponseEntity<TeamTask> updateTaskStatus(@PathVariable Long taskId,
                                                     @RequestParam TeamTask.TaskStatus status,
                                                     Authentication authentication) {
        SystemUser user = (SystemUser) authentication.getPrincipal();
        TeamTask updated = taskService.updateStatus(taskId, status, user);
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{taskId}/assign/{userId}")
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<Void> assignTask(@PathVariable Long taskId, @PathVariable Long userId) {
        orchestrationService.assignTask(taskId, userId);
        return ResponseEntity.ok().build();
    }
}

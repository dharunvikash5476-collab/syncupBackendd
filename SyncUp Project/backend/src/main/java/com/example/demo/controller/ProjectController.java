package com.example.demo.controller;

import com.example.demo.model.SystemUser;
import com.example.demo.model.TeamProject;
import com.example.demo.service.ProjectOrchestrationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectOrchestrationService projectService;

    public ProjectController(ProjectOrchestrationService projectService) {
        this.projectService = projectService;
    }

    @PostMapping
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<TeamProject> createProject(@RequestBody Map<String, String> body) {
        String name        = body.get("name");
        String description = body.get("description");
        LocalDate startDate = body.get("startDate") != null ? LocalDate.parse(body.get("startDate")) : null;
        LocalDate endDate   = body.get("endDate")   != null ? LocalDate.parse(body.get("endDate"))   : null;

        TeamProject project = projectService.createProject(name, description, startDate, endDate);
        return ResponseEntity.ok(project);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<TeamProject> updateProject(@PathVariable Long id,
                                                     @RequestBody Map<String, String> body) {
        String name        = body.get("name");
        String description = body.get("description");
        LocalDate startDate = body.get("startDate") != null ? LocalDate.parse(body.get("startDate")) : null;
        LocalDate endDate   = body.get("endDate")   != null ? LocalDate.parse(body.get("endDate"))   : null;

        TeamProject project = projectService.updateProject(id, name, description, startDate, endDate);
        return ResponseEntity.ok(project);
    }

    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<Void> archiveProject(@PathVariable Long id) {
        projectService.archiveProject(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping
    public ResponseEntity<List<TeamProject>> getAllProjects(Authentication authentication) {
        SystemUser user = (SystemUser) authentication.getPrincipal();

        if (user.getRole() == SystemUser.UserRole.TEAM_MEMBER) {
            return ResponseEntity.ok(projectService.getProjectsForUser(user.getId()));
        }

        return ResponseEntity.ok(projectService.getAllProjects());
    }

    @GetMapping("/{id}/progress")
    public ResponseEntity<Map<String, Object>> getProgress(@PathVariable Long id) {
        double completion = projectService.calculateCompletionPercentage(id);
        TeamProject.ProjectStatus status = projectService.getProjectStatus(id);

        Map<String, Object> result = new HashMap<>();
        result.put("completion", completion);
        result.put("status", status);
        return ResponseEntity.ok(result);
    }
}

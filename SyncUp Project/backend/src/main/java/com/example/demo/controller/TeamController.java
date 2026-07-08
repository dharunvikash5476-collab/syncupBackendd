package com.example.demo.controller;

import com.example.demo.model.SystemUser;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.TaskAssignmentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/team")
public class TeamController {

    private final SystemUserRepository userRepository;
    private final TaskAssignmentRepository assignmentRepository;

    public TeamController(SystemUserRepository userRepository, TaskAssignmentRepository assignmentRepository) {
        this.userRepository = userRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @GetMapping("/workload")
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<List<Map<String, Object>>> getWorkload() {
        List<SystemUser> members = userRepository.findAll().stream()
                .filter(u -> u.getRole() == SystemUser.UserRole.TEAM_MEMBER)
                .collect(Collectors.toList());

        List<Map<String, Object>> result = members.stream().map(member -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", member.getId());
            map.put("username", member.getUsername());
            map.put("taskCount", assignmentRepository.countByUserId(member.getId()));
            map.put("capacity", 5);
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(result);
    }

    @GetMapping("/members")
    @PreAuthorize("hasRole('PROJECT_COORDINATOR')")
    public ResponseEntity<List<SystemUser>> getMembers() {
        List<SystemUser> members = userRepository.findAll().stream()
                .filter(u -> u.getRole() == SystemUser.UserRole.TEAM_MEMBER)
                .collect(Collectors.toList());
        return ResponseEntity.ok(members);
    }
}

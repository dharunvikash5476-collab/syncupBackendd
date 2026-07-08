package com.example.demo.service;

import com.example.demo.model.SystemUser;
import com.example.demo.model.TaskAssignment;
import com.example.demo.model.TeamTask;
import com.example.demo.repository.SystemUserRepository;
import com.example.demo.repository.TaskAssignmentRepository;
import com.example.demo.repository.TeamTaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamOrchestrationService {

    private final TaskAssignmentRepository assignRepo;
    private final TeamTaskRepository taskRepo;
    private final SystemUserRepository userRepo;

    public TeamOrchestrationService(TaskAssignmentRepository assignRepo,
                                    TeamTaskRepository taskRepo,
                                    SystemUserRepository userRepo) {
        this.assignRepo = assignRepo;
        this.taskRepo = taskRepo;
        this.userRepo = userRepo;
    }

    @Transactional
    public void assignTask(Long taskId, Long userId) {
        TeamTask task = taskRepo.findById(taskId)
                .orElseThrow(() -> new RuntimeException("Task not found"));

        SystemUser user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        long count = assignRepo.countByUserId(userId);
        if (count >= 5) {
            throw new RuntimeException("User reached maximum task capacity (5)");
        }

        if (assignRepo.existsByTaskIdAndUserId(taskId, userId)) {
            throw new RuntimeException("User already assigned to this task");
        }

        TaskAssignment assignment = TaskAssignment.builder()
                .task(task)
                .user(user)
                .build();
        assignRepo.save(assignment);

        // Move from BACKLOG to IN_PROGRESS atomically
        if (task.getStatus() == TeamTask.TaskStatus.BACKLOG) {
            task.setStatus(TeamTask.TaskStatus.IN_PROGRESS);
            taskRepo.save(task);
        }
    }
}

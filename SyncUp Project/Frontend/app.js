/* ----------------------------------------------------
   SyncUp by Dharun - SPA Application Logic
   ---------------------------------------------------- */

// Application State
const state = {
    token: localStorage.getItem('syncup_token') || null,
    username: localStorage.getItem('syncup_username') || null,
    role: localStorage.getItem('syncup_role') || null,
    currentView: 'projects',
    projects: [],
    currentProject: null,
    tasks: [],
    teamMembers: []
};

// API Fetch Helper
async function apiFetch(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
    }

    const config = {
        ...options,
        headers
    };

    try {
        const response = await fetch(endpoint, config);
        
        // Handle unauthorized session expiration
        if (response.status === 401 || response.status === 403) {
            handleLogout();
            showAuthAlert("Session expired or access denied. Please login again.");
            throw new Error("Unauthorized");
        }

        // Handle empty responses
        if (response.status === 204 || response.headers.get('content-length') === '0') {
            return null;
        }

        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || `API error: ${response.status}`);
        }
        
        return data;
    } catch (error) {
        console.error(`API Fetch Error [${endpoint}]:`, error);
        throw error;
    }
}

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    if (state.token) {
        showDashboard();
    } else {
        showAuth();
    }
}

/* ----------------------------------------------------
   Authentication Functions
   ---------------------------------------------------- */

function showAuth() {
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('dashboard-section').classList.add('hidden');
    clearAuthAlert();
}

function showDashboard() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('dashboard-section').classList.remove('hidden');
    
    // Set user profile details
    document.getElementById('user-display-name').textContent = state.username;
    
    // Format role for user display
    const readableRole = state.role ? state.role.replace('ROLE_', '').replace('_', ' ') : 'User';
    document.getElementById('user-display-role').textContent = readableRole;
    
    // Set avatar initials
    const initials = state.username ? state.username.substring(0, 2).toUpperCase() : 'U';
    document.getElementById('user-avatar-initials').textContent = initials;

    // Toggle menu visibility based on role
    const isCoordinator = state.role === 'PROJECT_COORDINATOR' || state.role === 'ROLE_PROJECT_COORDINATOR';
    const workloadNav = document.getElementById('nav-workload');
    const newProjectBtn = document.getElementById('btn-create-project');
    
    if (isCoordinator) {
        workloadNav.classList.remove('hidden');
        newProjectBtn.classList.remove('hidden');
    } else {
        workloadNav.classList.add('hidden');
        newProjectBtn.classList.add('hidden');
    }

    // Default view
    switchView('projects');
}

function switchAuthTab(tab) {
    clearAuthAlert();
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginTab = document.getElementById('tab-login');
    const registerTab = document.getElementById('tab-register');

    if (tab === 'login') {
        loginForm.classList.add('active-form');
        registerForm.classList.remove('active-form');
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
    } else {
        loginForm.classList.remove('active-form');
        registerForm.classList.add('active-form');
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    clearAuthAlert();

    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        const response = await apiFetch('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });

        saveSession(response.token, response.username, response.role);
        showDashboard();
        
        // Reset form
        document.getElementById('login-form').reset();
    } catch (err) {
        showAuthAlert(err.message || "Invalid username or password.");
    }
}

async function handleRegister(e) {
    e.preventDefault();
    clearAuthAlert();

    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;

    try {
        const response = await apiFetch('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password, role })
        });

        saveSession(response.token, response.username, response.role);
        showDashboard();
        
        // Reset form
        document.getElementById('register-form').reset();
    } catch (err) {
        showAuthAlert(err.message || "Registration failed. Username or Email may be taken.");
    }
}

function saveSession(token, username, role) {
    state.token = token;
    state.username = username;
    state.role = role;
    localStorage.setItem('syncup_token', token);
    localStorage.setItem('syncup_username', username);
    localStorage.setItem('syncup_role', role);
}

function handleLogout() {
    state.token = null;
    state.username = null;
    state.role = null;
    localStorage.removeItem('syncup_token');
    localStorage.removeItem('syncup_username');
    localStorage.removeItem('syncup_role');
    
    // Hide details view if active
    document.getElementById('view-project-details-container').classList.add('hidden');
    
    showAuth();
}

function showAuthAlert(msg) {
    const alert = document.getElementById('auth-alert');
    alert.textContent = msg;
    alert.classList.remove('hidden');
}

function clearAuthAlert() {
    const alert = document.getElementById('auth-alert');
    alert.classList.add('hidden');
    alert.textContent = '';
}

function showGlobalAlert(msg, type = 'success') {
    const alert = document.getElementById('global-alert');
    alert.className = `alert alert-${type}`;
    alert.textContent = msg;
    alert.classList.remove('hidden');
    
    setTimeout(() => {
        alert.classList.add('hidden');
    }, 4000);
}

/* ----------------------------------------------------
   Navigation & Routing
   ---------------------------------------------------- */

function switchView(view) {
    state.currentView = view;
    
    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    
    // Hide all views
    document.getElementById('view-projects-container').classList.add('hidden');
    document.getElementById('view-workload-container').classList.add('hidden');
    document.getElementById('view-project-details-container').classList.add('hidden');
    
    const isCoordinator = state.role === 'PROJECT_COORDINATOR' || state.role === 'ROLE_PROJECT_COORDINATOR';
    const newProjectBtn = document.getElementById('btn-create-project');

    if (view === 'projects') {
        document.getElementById('nav-projects').classList.add('active');
        document.getElementById('view-projects-container').classList.remove('hidden');
        document.getElementById('view-title').textContent = "Projects";
        if (isCoordinator) newProjectBtn.classList.remove('hidden');
        loadProjects();
    } else if (view === 'workload') {
        document.getElementById('nav-workload').classList.add('active');
        document.getElementById('view-workload-container').classList.remove('hidden');
        document.getElementById('view-title').textContent = "Team Workload Monitor";
        newProjectBtn.classList.add('hidden');
        loadWorkload();
    }
}

/* ----------------------------------------------------
   Projects Management
   ---------------------------------------------------- */

async function loadProjects() {
    try {
        const response = await apiFetch('/api/projects');
        state.projects = response || [];
        
        // Fetch progress for each project in parallel
        const projectGrid = document.getElementById('projects-grid');
        const emptyState = document.getElementById('projects-empty-state');
        
        if (state.projects.length === 0) {
            projectGrid.innerHTML = '';
            emptyState.classList.remove('hidden');
            return;
        }
        
        emptyState.classList.add('hidden');
        projectGrid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 20px;">
                <span class="capacity-text">Loading projects status...</span>
            </div>
        `;

        // Render projects layout
        projectGrid.innerHTML = '';
        
        for (const project of state.projects) {
            // Get progress asynchronously
            let progress = { completion: 0, status: 'PLANNING' };
            try {
                progress = await apiFetch(`/api/projects/${project.id}/progress`);
            } catch (err) {
                console.error("Failed to load progress for project", project.id, err);
            }

            const card = document.createElement('div');
            card.className = 'project-card';
            card.id = `project-card-${project.id}`;
            
            // Format status badge class
            const statusClass = progress.status.toLowerCase();
            const isCoordinator = state.role === 'PROJECT_COORDINATOR' || state.role === 'ROLE_PROJECT_COORDINATOR';
            
            card.innerHTML = `
                <div class="project-card-header">
                    <h3 class="project-title" onclick="loadProjectDetails(${project.id})">${escapeHTML(project.name)}</h3>
                    <span class="badge badge-${statusClass}">${progress.status}</span>
                </div>
                <p class="project-desc">${escapeHTML(project.description || 'No description provided.')}</p>
                <div class="project-dates">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span>${formatDate(project.startDate)} &mdash; ${formatDate(project.endDate)}</span>
                </div>
                
                <div class="project-progress-wrapper">
                    <div class="progress-label">
                        <span>Completion</span>
                        <span>${progress.completion.toFixed(0)}%</span>
                    </div>
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill" style="width: ${progress.completion}%"></div>
                    </div>
                </div>

                <div class="project-card-footer">
                    <button type="button" class="btn btn-secondary" onclick="loadProjectDetails(${project.id})">View Board</button>
                    ${isCoordinator ? `
                        <div class="project-actions">
                            <button type="button" class="btn-icon" onclick="openProjectModal(${project.id})" title="Edit Project">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            </button>
                            <button type="button" class="btn-icon btn-icon-danger" onclick="archiveProject(${project.id})" title="Archive Project">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
            projectGrid.appendChild(card);
        }

    } catch (err) {
        showGlobalAlert(err.message || "Failed to load projects.", "danger");
    }
}

// Project Modal Handling
function openProjectModal(projectId = null) {
    const modal = document.getElementById('project-modal');
    const title = document.getElementById('project-modal-title');
    const form = document.getElementById('project-form');
    
    form.reset();
    document.getElementById('project-form-id').value = '';
    
    if (projectId) {
        title.textContent = "Edit Project Settings";
        const proj = state.projects.find(p => p.id === projectId);
        if (proj) {
            document.getElementById('project-form-id').value = proj.id;
            document.getElementById('project-name').value = proj.name;
            document.getElementById('project-desc').value = proj.description || '';
            document.getElementById('project-start-date').value = proj.startDate || '';
            document.getElementById('project-end-date').value = proj.endDate || '';
        }
    } else {
        title.textContent = "Create New Project Workspace";
    }
    
    modal.classList.remove('hidden');
}

function closeProjectModal() {
    document.getElementById('project-modal').classList.add('hidden');
}

async function handleProjectSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('project-form-id').value;
    const name = document.getElementById('project-name').value.trim();
    const description = document.getElementById('project-desc').value.trim();
    const startDate = document.getElementById('project-start-date').value;
    const endDate = document.getElementById('project-end-date').value;

    const payload = { name, description, startDate, endDate };

    try {
        if (id) {
            // Update
            await apiFetch(`/api/projects/${id}`, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
            showGlobalAlert("Project successfully updated!");
        } else {
            // Create
            await apiFetch('/api/projects', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            showGlobalAlert("Project successfully created!");
        }
        
        closeProjectModal();
        loadProjects();
    } catch (err) {
        showGlobalAlert(err.message || "Failed to save project. Ensure dates are valid.", "danger");
    }
}

async function archiveProject(id) {
    if (!confirm("Are you sure you want to archive this project? This will freeze edits for non-coordinators.")) {
        return;
    }

    try {
        await apiFetch(`/api/projects/${id}/archive`, {
            method: 'PATCH'
        });
        showGlobalAlert("Project archived successfully!");
        loadProjects();
    } catch (err) {
        showGlobalAlert(err.message || "Failed to archive project.", "danger");
    }
}

/* ----------------------------------------------------
   Project Details & Kanban Task Board
   ---------------------------------------------------- */

async function loadProjectDetails(projectId) {
    try {
        // Toggle view
        document.getElementById('view-projects-container').classList.add('hidden');
        document.getElementById('view-workload-container').classList.add('hidden');
        document.getElementById('view-project-details-container').classList.remove('hidden');
        document.getElementById('view-title').textContent = "Workspace Board";

        // Load project meta
        const project = state.projects.find(p => p.id === projectId) || await apiFetch(`/api/projects`);
        const activeProj = Array.isArray(project) ? project.find(p => p.id === projectId) : project;
        state.currentProject = activeProj;

        // Fetch tasks
        state.tasks = await apiFetch(`/api/tasks/project/${projectId}`) || [];
        
        // Fetch project progress
        const progressInfo = await apiFetch(`/api/projects/${projectId}/progress`);

        renderProjectHeader(activeProj, progressInfo);
        renderKanbanBoard();
        
        // Load team members list asynchronously for task modals
        const isCoordinator = state.role === 'PROJECT_COORDINATOR' || state.role === 'ROLE_PROJECT_COORDINATOR';
        if (isCoordinator) {
            loadTeamMembersCache();
        }

    } catch (err) {
        showGlobalAlert("Failed to load project details.", "danger");
        switchView('projects');
    }
}

function renderProjectHeader(project, progressInfo) {
    document.getElementById('detail-project-name').textContent = project.name;
    document.getElementById('detail-project-desc').textContent = project.description || 'No description provided.';
    document.getElementById('detail-project-dates').innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <span>${formatDate(project.startDate)} &mdash; ${formatDate(project.endDate)}</span>
    `;
    
    // Status Badge
    const statusTag = document.getElementById('detail-project-status');
    statusTag.textContent = progressInfo.status;
    statusTag.className = `meta-tag badge-${progressInfo.status.toLowerCase()}`;

    // Progress Bar
    document.getElementById('detail-project-progress-num').textContent = `${progressInfo.completion.toFixed(0)}%`;
    document.getElementById('detail-project-progress-fill').style.width = `${progressInfo.completion}%`;

    // Action button checks
    const isCoordinator = state.role === 'PROJECT_COORDINATOR' || state.role === 'ROLE_PROJECT_COORDINATOR';
    const addTaskBtn = document.getElementById('btn-add-task');
    
    if (isCoordinator && progressInfo.status !== 'ARCHIVED') {
        addTaskBtn.classList.remove('hidden');
    } else {
        addTaskBtn.classList.add('hidden');
    }
}

function renderKanbanBoard() {
    const columns = {
        'BACKLOG': [],
        'IN_PROGRESS': [],
        'TESTING': [],
        'DONE': []
    };

    // Filter tasks into columns
    state.tasks.forEach(task => {
        if (columns[task.status]) {
            columns[task.status].push(task);
        }
    });

    const isCoordinator = state.role === 'PROJECT_COORDINATOR' || state.role === 'ROLE_PROJECT_COORDINATOR';
    const isMember = state.role === 'TEAM_MEMBER' || state.role === 'ROLE_TEAM_MEMBER';
    const isArchived = state.currentProject.status === 'ARCHIVED';

    // Render columns
    Object.keys(columns).forEach(status => {
        const countBadge = document.getElementById(`count-${status.toLowerCase().replace('_', '-')}`);
        const cardContainer = document.getElementById(`cards-${status.toLowerCase().replace('_', '-')}`);
        
        const columnTasks = columns[status];
        countBadge.textContent = columnTasks.length;
        cardContainer.innerHTML = '';

        if (columnTasks.length === 0) {
            cardContainer.innerHTML = `<div class="capacity-text" style="text-align:center; padding:20px; font-style:italic;">No tasks in this status</div>`;
            return;
        }

        columnTasks.forEach(task => {
            const card = document.createElement('div');
            card.className = 'task-card';
            card.id = `task-card-${task.id}`;
            
            // Format priority colors
            const priorityClass = task.priority.toLowerCase();
            
            // Formulate Action Buttons based on User Role & Status rules
            let actionsHTML = '';
            
            if (!isArchived) {
                if (isCoordinator) {
                    // Coordinators can assign tasks & move tasks anywhere
                    actionsHTML = `
                        <div class="task-actions">
                            <button type="button" class="task-btn" onclick="openAssignModal(${task.id})" title="Assign member">Assign</button>
                            <select class="form-select select-mini" onchange="moveTaskCoordinator(${task.id}, this.value)" style="margin-top: 4px; padding: 4px 8px; font-size: 11px;">
                                <option value="" disabled selected>Move to...</option>
                                <option value="BACKLOG" ${task.status === 'BACKLOG' ? 'disabled' : ''}>Backlog</option>
                                <option value="IN_PROGRESS" ${task.status === 'IN_PROGRESS' ? 'disabled' : ''}>In Progress</option>
                                <option value="TESTING" ${task.status === 'TESTING' ? 'disabled' : ''}>Testing</option>
                                <option value="DONE" ${task.status === 'DONE' ? 'disabled' : ''}>Completed</option>
                            </select>
                        </div>
                    `;
                } else if (isMember) {
                    // Members must transition tasks sequentially
                    let buttonLabel = '';
                    let nextStatus = '';
                    
                    if (task.status === 'BACKLOG') {
                        // Wait! Can a team member trigger transition from backlog?
                        // Actually, assignments automatically move tasks from BACKLOG to IN_PROGRESS.
                        // But if they have BACKLOG tasks, they might want to move it to IN_PROGRESS.
                        buttonLabel = 'Start Progress';
                        nextStatus = 'IN_PROGRESS';
                    } else if (task.status === 'IN_PROGRESS') {
                        buttonLabel = 'Send to Testing';
                        nextStatus = 'TESTING';
                    } else if (task.status === 'TESTING') {
                        buttonLabel = 'Mark Completed';
                        nextStatus = 'DONE';
                    }

                    if (buttonLabel && nextStatus) {
                        actionsHTML = `
                            <div class="task-actions">
                                <button type="button" class="task-btn btn-primary" onclick="updateTaskStatus(${task.id}, '${nextStatus}')">
                                    <span>${buttonLabel}</span>
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width:12px; height:12px;"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                                </button>
                            </div>
                        `;
                    }
                }
            }

            card.innerHTML = `
                <div class="task-card-header">
                    <span class="task-title">${escapeHTML(task.title)}</span>
                    <span class="priority-pill priority-${priorityClass}">${task.priority}</span>
                </div>
                <p class="task-desc">${escapeHTML(task.description || 'No description provided.')}</p>
                <div class="task-card-footer">
                    <div class="task-date">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span>Due: ${task.dueDate ? formatDate(task.dueDate) : 'No deadline'}</span>
                    </div>
                </div>
                ${actionsHTML}
            `;
            
            cardContainer.appendChild(card);
        });
    });
}

// Create Task Handler
function openTaskModal() {
    document.getElementById('task-form').reset();
    document.getElementById('task-modal').classList.remove('hidden');
}

function closeTaskModal() {
    document.getElementById('task-modal').classList.add('hidden');
}

async function handleTaskSubmit(e) {
    e.preventDefault();
    
    const projectId = state.currentProject.id;
    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-desc').value.trim();
    const priority = document.getElementById('task-priority').value;
    const dueDate = document.getElementById('task-due-date').value || null;

    try {
        await apiFetch('/api/tasks', {
            method: 'POST',
            body: JSON.stringify({ projectId, title, description, priority, dueDate })
        });
        
        showGlobalAlert("Task created successfully!");
        closeTaskModal();
        
        // Refresh project board
        loadProjectDetails(projectId);
    } catch (err) {
        showGlobalAlert(err.message || "Failed to create task.", "danger");
    }
}

// Task Status Updates (Sequential)
async function updateTaskStatus(taskId, nextStatus) {
    try {
        await apiFetch(`/api/tasks/${taskId}/status?status=${nextStatus}`, {
            method: 'PATCH'
        });
        showGlobalAlert(`Task status updated to ${nextStatus.replace('_', ' ')}`);
        loadProjectDetails(state.currentProject.id);
    } catch (err) {
        showGlobalAlert(err.message || "Invalid workflow transition.", "danger");
    }
}

// Coordinator specific status changes (can move anywhere)
async function moveTaskCoordinator(taskId, status) {
    if (!status) return;
    updateTaskStatus(taskId, status);
}

// Assignment logic
async function loadTeamMembersCache() {
    try {
        const members = await apiFetch('/api/team/members');
        state.teamMembers = members || [];
    } catch (err) {
        console.error("Failed to load team members list.", err);
    }
}

function openAssignModal(taskId) {
    const modal = document.getElementById('assign-modal');
    document.getElementById('assign-task-id').value = taskId;
    
    const dropdown = document.getElementById('assign-user-id');
    dropdown.innerHTML = '';
    
    if (state.teamMembers.length === 0) {
        dropdown.innerHTML = '<option value="" disabled>No team members found</option>';
    } else {
        dropdown.innerHTML = '<option value="" disabled selected>Select a member...</option>';
        state.teamMembers.forEach(member => {
            const opt = document.createElement('option');
            opt.value = member.id;
            opt.textContent = `${member.username} (${member.email})`;
            dropdown.appendChild(opt);
        });
    }

    modal.classList.remove('hidden');
}

function closeAssignModal() {
    document.getElementById('assign-modal').classList.add('hidden');
}

async function handleAssignSubmit(e) {
    e.preventDefault();
    
    const taskId = document.getElementById('assign-task-id').value;
    const userId = document.getElementById('assign-user-id').value;

    if (!userId) {
        showGlobalAlert("Please select a team member.", "danger");
        return;
    }

    try {
        await apiFetch(`/api/tasks/${taskId}/assign/${userId}`, {
            method: 'POST'
        });
        showGlobalAlert("Task assigned successfully!");
        closeAssignModal();
        
        // Refresh project board (assignment updates status to IN_PROGRESS)
        loadProjectDetails(state.currentProject.id);
    } catch (err) {
        showGlobalAlert(err.message || "Failed to assign task. User might be at full capacity.", "danger");
    }
}

/* ----------------------------------------------------
   Team Workload Monitor
   ---------------------------------------------------- */

async function loadWorkload() {
    try {
        const workloadData = await apiFetch('/api/team/workload');
        const tbody = document.getElementById('workload-tbody');
        tbody.innerHTML = '';

        if (!workloadData || workloadData.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;">No team members registered yet.</td></tr>`;
            return;
        }

        workloadData.forEach(row => {
            const tr = document.createElement('tr');
            
            // Capacity checks
            const count = row.taskCount;
            const cap = row.capacity;
            const percent = (count / cap) * 100;
            
            // Indicator and status style
            let indicatorClass = 'indicator-optimal';
            let label = 'Optimal';
            
            if (count >= 5) {
                indicatorClass = 'indicator-overloaded';
                label = 'Overloaded (Locked)';
            } else if (count === 4) {
                indicatorClass = 'indicator-heavy';
                label = 'Heavy Load';
            }

            tr.innerHTML = `
                <td><strong>${escapeHTML(row.username)}</strong></td>
                <td>${count} / ${cap} active tasks</td>
                <td>
                    <div class="inline-progress" style="min-width: 140px;">
                        <div class="progress-bar-container">
                            <div class="progress-bar-fill" style="width: ${percent}%; background-color: var(--${indicatorClass === 'indicator-optimal' ? 'primary-green' : indicatorClass === 'indicator-heavy' ? 'priority-medium' : 'priority-high'});"></div>
                        </div>
                        <span class="capacity-text">${percent.toFixed(0)}%</span>
                    </div>
                </td>
                <td>
                    <span class="status-indicator ${indicatorClass}">${label}</span>
                </td>
            `;
            tbody.appendChild(tr);
        });

    } catch (err) {
        showGlobalAlert("Failed to load workload data. Access restricted.", "danger");
        switchView('projects');
    }
}

/* ----------------------------------------------------
   Utility Formatting Functions
   ---------------------------------------------------- */

function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
        return dateStr;
    }
}

function escapeHTML(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

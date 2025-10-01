// project-ui.js - Project-specific UI components and rendering
import { DOMUtils, NotificationUtils } from './dom-utils.js';

export class ProjectUI {
    constructor(app) {
        this.app = app;
        this.setupProjectEventListeners();
    }

    // Setup event listeners specific to projects
    setupProjectEventListeners() {
        // Project form submission
        DOMUtils.addSubmitHandler('projectForm', (e) => this.handleProjectSubmit(e));
        
        // Setup modal close on outside click
        DOMUtils.setupModalCloseOnOutsideClick('projectModal');
        
        // Make functions globally available for onclick handlers
        window.showNewProjectModal = () => this.showNewProjectModal();
        window.hideProjectModal = () => this.hideProjectModal();
        window.selectProject = (id) => this.selectProject(id);
        window.deleteProject = (id) => this.deleteProject(id);
    }

    // Render all projects in sidebar
    renderProjects() {
        DOMUtils.clearContainer('projectList');

        this.app.projects.forEach(project => {
            const projectElement = this.createProjectElement(project);
            DOMUtils.appendToContainer('projectList', projectElement);
        });
    }

    // Create a single project element
    createProjectElement(project) {
        const isActive = project.id === this.app.currentProjectId;
        const todoCount = project.getTodoCount();
        const completedCount = project.getCompletedCount();
        
        const projectElement = DOMUtils.createElementWithHTML('div',
            `project-item ${isActive ? 'active' : ''}`,
            `
                <div class="project-info">
                    <span class="project-name">${this.escapeHtml(project.name)}</span>
                    <span class="project-count">${completedCount}/${todoCount}</span>
                </div>
            `
        );

        // Add click handler to select project
        projectElement.addEventListener('click', (e) => {
            // Don't trigger if clicking delete button
            if (e.target.classList.contains('delete-project-btn')) {
                return;
            }
            this.selectProject(project.id);
        });

        // Add right-click context menu for delete
        projectElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.showProjectContextMenu(project.id, e.clientX, e.clientY);
        });

        // Add delete button (only show on hover, and not for last project)
        if (this.app.projects.length > 1) {
            const deleteBtn = DOMUtils.createElement('button', 'delete-project-btn', '×');
            deleteBtn.title = 'Delete project';
            deleteBtn.onclick = (e) => {
                e.stopPropagation();
                this.deleteProject(project.id);
            };
            projectElement.appendChild(deleteBtn);
        }

        return projectElement;
    }

    // Show context menu for project (right-click menu)
    showProjectContextMenu(projectId, x, y) {
        // Remove any existing context menu
        const existingMenu = document.querySelector('.context-menu');
        if (existingMenu) {
            existingMenu.remove();
        }

        // Don't show delete option for last project
        if (this.app.projects.length <= 1) {
            return;
        }

        const project = this.app.getProject(projectId);
        const menu = DOMUtils.createElementWithHTML('div', 'context-menu', `
            <div class="context-menu-item" onclick="deleteProject(${projectId})">
                Delete "${this.escapeHtml(project.name)}"
            </div>
        `);

        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
        document.body.appendChild(menu);

        // Close menu on click outside
        setTimeout(() => {
            document.addEventListener('click', function closeMenu() {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            });
        }, 10);
    }

    // Select a project (make it the current project)
    selectProject(projectId) {
        try {
            this.app.setCurrentProject(projectId);
            this.renderProjects(); // Re-render to show active state
            
            // Notify other UI components that project changed
            if (this.onProjectChange) {
                this.onProjectChange();
            }
        } catch (error) {
            NotificationUtils.showError(`Failed to select project: ${error.message}`);
        }
    }

    // Delete a project with confirmation
    deleteProject(projectId) {
        const project = this.app.getProject(projectId);
        
        if (!project) {
            NotificationUtils.showError('Project not found');
            return;
        }

        const todoCount = project.getTodoCount();
        let confirmMessage = `Are you sure you want to delete "${project.name}"?`;
        
        if (todoCount > 0) {
            confirmMessage += `\n\nThis will also delete ${todoCount} todo${todoCount === 1 ? '' : 's'}.`;
        }

        if (!confirm(confirmMessage)) {
            return;
        }

        try {
            this.app.deleteProject(projectId);
            NotificationUtils.showSuccess(`Project "${project.name}" deleted successfully`);
            
            this.renderProjects();
            
            // Notify other UI components that project changed
            if (this.onProjectChange) {
                this.onProjectChange();
            }
        } catch (error) {
            NotificationUtils.showError(`Failed to delete project: ${error.message}`);
        }
    }

    // Show modal for creating new project
    showNewProjectModal() {
        // Reset form
        DOMUtils.resetForm('projectForm');
        DOMUtils.clearAllFieldErrors('projectForm');
        
        // Show modal
        DOMUtils.showModal('projectModal');
    }

    // Hide project modal
    hideProjectModal() {
        DOMUtils.hideModal('projectModal');
        DOMUtils.resetForm('projectForm');
        DOMUtils.clearAllFieldErrors('projectForm');
    }

    // Handle project form submission
    handleProjectSubmit(e) {
        // Clear previous errors
        DOMUtils.clearAllFieldErrors('projectForm');
        
        // Get form data
        const formData = DOMUtils.getFormData('projectForm');
        
        // Validate form
        if (!this.validateProjectForm(formData)) {
            return;
        }

        try {
            const project = this.app.createProject(formData.projectName.trim());
            
            NotificationUtils.showSuccess(`Project "${project.name}" created successfully`);
            
            // Switch to the new project
            this.selectProject(project.id);
            
            // Close modal and refresh UI
            this.hideProjectModal();
            this.renderProjects();
            
        } catch (error) {
            NotificationUtils.showError(error.message);
        }
    }

    // Validate project form data
    validateProjectForm(formData) {
        let isValid = true;

        // Validate project name
        if (!formData.projectName || formData.projectName.trim() === '') {
            DOMUtils.showFieldError('projectName', 'Project name is required');
            isValid = false;
        } else if (formData.projectName.trim().length > 50) {
            DOMUtils.showFieldError('projectName', 'Project name must be less than 50 characters');
            isValid = false;
        } else if (this.isDuplicateProjectName(formData.projectName.trim())) {
            DOMUtils.showFieldError('projectName', 'A project with this name already exists');
            isValid = false;
        }

        return isValid;
    }

    // Check if project name already exists
    isDuplicateProjectName(name) {
        return this.app.projects.some(project => 
            project.name.toLowerCase() === name.toLowerCase()
        );
    }

    // Escape HTML to prevent XSS attacks
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Get project by name (helper method)
    findProjectByName(name) {
        return this.app.projects.find(project => 
            project.name.toLowerCase() === name.toLowerCase()
        );
    }

    // Set callback for when project changes
    setProjectChangeCallback(callback) {
        this.onProjectChange = callback;
    }

    // Get current project info
    getCurrentProjectInfo() {
        const project = this.app.getCurrentProject();
        if (!project) return null;

        return {
            id: project.id,
            name: project.name,
            todoCount: project.getTodoCount(),
            completedCount: project.getCompletedCount(),
            incompleteCount: project.getIncompleteTodos().length
        };
    }

    // Render project selector dropdown (alternative view)
    renderProjectSelector() {
        const selector = document.getElementById('projectSelector');
        if (!selector) return;

        selector.innerHTML = '';

        this.app.projects.forEach(project => {
            const option = document.createElement('option');
            option.value = project.id;
            option.textContent = `${project.name} (${project.getCompletedCount()}/${project.getTodoCount()})`;
            option.selected = project.id === this.app.currentProjectId;
            selector.appendChild(option);
        });

        // Add change handler
        selector.onchange = (e) => {
            this.selectProject(Number(e.target.value));
        };
    }
}
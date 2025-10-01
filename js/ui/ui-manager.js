// ui-manager.js - Main UI controller that coordinates all UI components
import { ProjectUI } from './project-ui.js';
import { TodoUI } from './todo-ui.js';
import { DOMUtils, NotificationUtils } from '../utils/dom-utils.js';

export class UIManager {
    constructor(app) {
        this.app = app;
        
        // Initialize sub-UI components
        this.projectUI = new ProjectUI(app);
        this.todoUI = new TodoUI(app);
        
        // Set up cross-component communication
        this.setupCrossComponentCallbacks();
        
        // Setup global UI event listeners
        this.setupGlobalEventListeners();
        
        // Initial render
        this.render();
    }

    // Setup callbacks between UI components
    setupCrossComponentCallbacks() {
        // When project changes, update todo list
        this.projectUI.setProjectChangeCallback(() => {
            this.todoUI.renderTodos();
            this.updateHeader();
        });
    }

    // Setup global event listeners (keyboard shortcuts, window events, etc.)
    setupGlobalEventListeners() {
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Window resize handler
        window.addEventListener('resize', () => this.handleResize());
        
        // Before unload warning (if there are unsaved changes)
        window.addEventListener('beforeunload', (e) => this.handleBeforeUnload(e));
        
        // Escape key to close modals
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    // Handle keyboard shortcuts
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + N - New todo
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            this.todoUI.showNewTodoModal();
        }
        
        // Ctrl/Cmd + Shift + N - New project
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'N') {
            e.preventDefault();
            this.projectUI.showNewProjectModal();
        }
        
        // Ctrl/Cmd + K - Focus search (if implemented)
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('searchInput');
            if (searchInput) searchInput.focus();
        }
    }

    // Handle window resize
    handleResize() {
        // Add responsive behavior if needed
        const width = window.innerWidth;
        
        // Example: Hide sidebar on mobile
        if (width < 768) {
            document.querySelector('.sidebar')?.classList.add('mobile-hidden');
        } else {
            document.querySelector('.sidebar')?.classList.remove('mobile-hidden');
        }
    }

    // Handle before unload (warn about unsaved changes)
    handleBeforeUnload(e) {
        // This is handled automatically by localStorage, but you could
        // add additional logic here if needed
        // e.preventDefault();
        // e.returnValue = '';
    }

    // Close all open modals
    closeAllModals() {
        DOMUtils.hideModal('todoModal');
        DOMUtils.hideModal('projectModal');
    }

    // Main render method - renders entire UI
    render() {
        this.projectUI.renderProjects();
        this.todoUI.renderTodos();
        this.updateHeader();
        this.updateStatistics();
    }

    // Update header with current project info
    updateHeader() {
        const projectInfo = this.projectUI.getCurrentProjectInfo();
        
        if (projectInfo) {
            DOMUtils.setText('currentProjectTitle', projectInfo.name);
            
            // Update todo count in header if element exists
            const headerCount = document.getElementById('headerTodoCount');
            if (headerCount) {
                headerCount.textContent = `${projectInfo.completedCount}/${projectInfo.todoCount}`;
            }
        }
    }

    // Update statistics display
    updateStatistics() {
        const stats = this.app.getStatistics();
        
        const statsContainer = document.getElementById('appStatistics');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <div class="stat-card">
                    <div class="stat-value">${stats.totalProjects}</div>
                    <div class="stat-label">Projects</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.totalTodos}</div>
                    <div class="stat-label">Total Todos</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.completedTodos}</div>
                    <div class="stat-label">Completed</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value ${stats.overdueTodos > 0 ? 'stat-warning' : ''}">${stats.overdueTodos}</div>
                    <div class="stat-label">Overdue</div>
                </div>
            `;
        }
    }

    // Refresh entire UI (useful after bulk operations)
    refresh() {
        this.render();
        NotificationUtils.show('UI refreshed', 'info', 1000);
    }

    // Show loading state
    showLoading(message = 'Loading...') {
        const loadingOverlay = DOMUtils.createElementWithHTML('div', 'loading-overlay', `
            <div class="loading-spinner"></div>
            <div class="loading-message">${message}</div>
        `);
        
        loadingOverlay.id = 'loadingOverlay';
        document.body.appendChild(loadingOverlay);
    }

    // Hide loading state
    hideLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.remove();
        }
    }

    // Show confirmation dialog
    showConfirmDialog(message, onConfirm, onCancel) {
        const overlay = DOMUtils.createElementWithHTML('div', 'confirm-overlay', `
            <div class="confirm-dialog">
                <div class="confirm-message">${message}</div>
                <div class="confirm-actions">
                    <button class="btn btn-secondary" id="confirmCancel">Cancel</button>
                    <button class="btn btn-danger" id="confirmOk">Confirm</button>
                </div>
            </div>
        `);

        document.body.appendChild(overlay);

        document.getElementById('confirmOk').onclick = () => {
            overlay.remove();
            if (onConfirm) onConfirm();
        };

        document.getElementById('confirmCancel').onclick = () => {
            overlay.remove();
            if (onCancel) onCancel();
        };

        // Close on overlay click
        overlay.onclick = (e) => {
            if (e.target === overlay) {
                overlay.remove();
                if (onCancel) onCancel();
            }
        };
    }

    // Export data (download as JSON)
    exportData() {
        try {
            const data = this.app.exportData();
            if (!data) {
                NotificationUtils.showError('No data to export');
                return;
            }

            const dataStr = JSON.stringify(data, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            
            const link = document.createElement('a');
            link.href = url;
            link.download = `todo-app-backup-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            
            URL.revokeObjectURL(url);
            
            NotificationUtils.showSuccess('Data exported successfully');
        } catch (error) {
            NotificationUtils.showError(`Export failed: ${error.message}`);
        }
    }

    // Import data (upload JSON file)
    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            
            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    
                    this.showConfirmDialog(
                        'This will replace all current data. Are you sure?',
                        () => {
                            const success = this.app.importData(data);
                            if (success) {
                                NotificationUtils.showSuccess('Data imported successfully');
                                this.render();
                            } else {
                                NotificationUtils.showError('Failed to import data');
                            }
                        }
                    );
                } catch (error) {
                    NotificationUtils.showError(`Import failed: ${error.message}`);
                }
            };
            
            reader.onerror = () => {
                NotificationUtils.showError('Failed to read file');
            };
            
            reader.readAsText(file);
        };
        
        input.click();
    }

    // Clear all data with confirmation
    clearAllData() {
        this.showConfirmDialog(
            'This will delete ALL projects and todos. This action cannot be undone!',
            () => {
                try {
                    this.app.clearAllData();
                    NotificationUtils.showSuccess('All data cleared');
                    this.render();
                } catch (error) {
                    NotificationUtils.showError(`Failed to clear data: ${error.message}`);
                }
            }
        );
    }

    // Search todos across all projects
    searchTodos(query) {
        if (!query || query.trim() === '') {
            this.todoUI.renderTodos();
            return;
        }

        const results = this.app.searchTodos(query);
        
        if (results.length === 0) {
            this.todoUI.renderEmptyState(`No todos found matching "${query}"`);
            return;
        }

        // Render search results
        DOMUtils.clearContainer('todoList');
        
        const searchHeader = DOMUtils.createElement('div', 'search-results-header', 
            `Found ${results.length} result${results.length === 1 ? '' : 's'} for "${query}"`);
        DOMUtils.appendToContainer('todoList', searchHeader);

        results.forEach(result => {
            const todoElement = this.todoUI.createTodoElement(result.todo);
            
            // Add project badge to show which project this todo belongs to
            const projectBadge = DOMUtils.createElement('span', 'project-badge', result.project.name);
            todoElement.querySelector('.todo-header').appendChild(projectBadge);
            
            DOMUtils.appendToContainer('todoList', todoElement);
        });
    }

    // Setup search functionality
    setupSearch() {
        const searchInput = document.getElementById('searchInput');
        if (!searchInput) return;

        let searchTimeout;
        
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            
            // Debounce search for better performance
            searchTimeout = setTimeout(() => {
                this.searchTodos(e.target.value);
            }, 300);
        });

        // Clear search button
        const clearSearchBtn = document.getElementById('clearSearch');
        if (clearSearchBtn) {
            clearSearchBtn.addEventListener('click', () => {
                searchInput.value = '';
                this.todoUI.renderTodos();
            });
        }
    }

    // Show app info/about modal
    showAboutModal() {
        const aboutContent = `
            <div class="about-content">
                <h2>Todo Application</h2>
                <p>A modern, feature-rich todo management application.</p>
                
                <h3>Features:</h3>
                <ul>
                    <li>Multiple projects</li>
                    <li>Priority levels</li>
                    <li>Due dates with overdue tracking</li>
                    <li>Search functionality</li>
                    <li>Data persistence with localStorage</li>
                    <li>Import/Export functionality</li>
                </ul>
                
                <h3>Keyboard Shortcuts:</h3>
                <ul>
                    <li><kbd>Ctrl/Cmd + N</kbd> - New Todo</li>
                    <li><kbd>Ctrl/Cmd + Shift + N</kbd> - New Project</li>
                    <li><kbd>Ctrl/Cmd + K</kbd> - Focus Search</li>
                    <li><kbd>Esc</kbd> - Close Modals</li>
                </ul>
                
                <div class="about-footer">
                    <button class="btn btn-secondary" onclick="DOMUtils.hideModal('aboutModal')">Close</button>
                </div>
            </div>
        `;

        const aboutModal = DOMUtils.createElementWithHTML('div', 'modal', `
            <div class="modal-content">${aboutContent}</div>
        `);
        
        aboutModal.id = 'aboutModal';
        document.body.appendChild(aboutModal);
        DOMUtils.showModal('aboutModal');
        
        // Remove on close
        aboutModal.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                aboutModal.remove();
            }
        });
    }

    // Initialize UI with welcome message for first-time users
    initializeFirstTimeUser() {
        const hasSeenWelcome = localStorage.getItem('hasSeenWelcome');
        
        if (!hasSeenWelcome) {
            setTimeout(() => {
                NotificationUtils.show('Welcome! Start by adding your first todo.', 'info', 5000);
                localStorage.setItem('hasSeenWelcome', 'true');
            }, 500);
        }
    }

    // Get UI state for debugging
    getUIState() {
        return {
            currentProject: this.app.currentProjectId,
            projectsCount: this.app.projects.length,
            todosInCurrentProject: this.app.getCurrentProject()?.getTodoCount() || 0,
            modalsOpen: {
                todo: document.getElementById('todoModal')?.style.display === 'flex',
                project: document.getElementById('projectModal')?.style.display === 'flex'
            }
        };
    }

    // Log UI state (for debugging)
    logState() {
        console.log('=== UI State ===');
        console.log(this.getUIState());
        console.log('=== App Statistics ===');
        console.log(this.app.getStatistics());
    }
}
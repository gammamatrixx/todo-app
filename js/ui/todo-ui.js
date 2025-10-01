// todo-ui.js - Todo-specific UI components and rendering
import { DOMUtils, DateUtils, NotificationUtils } from './dom-utils.js';

export class TodoUI {
    constructor(app) {
        this.app = app;
        this.editingTodoId = null;
        this.setupTodoEventListeners();
    }

    // Setup event listeners specific to todos
    setupTodoEventListeners() {
        // Todo form submission
        DOMUtils.addSubmitHandler('todoForm', (e) => this.handleTodoSubmit(e));
        
        // Setup modal close on outside click
        DOMUtils.setupModalCloseOnOutsideClick('todoModal');
        
        // Make functions globally available for onclick handlers
        window.showNewTodoModal = () => this.showNewTodoModal();
        window.hideTodoModal = () => this.hideTodoModal();
        window.editTodo = (id) => this.editTodo(id);
        window.deleteTodo = (id) => this.deleteTodo(id);
        window.toggleTodoComplete = (id) => this.toggleTodoComplete(id);
    }

    // Render all todos for current project
    renderTodos() {
        const currentProject = this.app.getCurrentProject();
        
        if (!currentProject) {
            this.renderEmptyState('No project selected');
            return;
        }

        // Update project title in header
        DOMUtils.setText('currentProjectTitle', currentProject.name);
        
        // Clear current todos
        DOMUtils.clearContainer('todoList');
        
        // Get sorted todos (incomplete first, then by priority and date)
        const todos = currentProject.getSortedTodos();
        
        if (todos.length === 0) {
            this.renderEmptyState('No todos yet. Click "Add Todo" to get started!');
            return;
        }

        // Render each todo
        todos.forEach(todo => {
            const todoElement = this.createTodoElement(todo);
            DOMUtils.appendToContainer('todoList', todoElement);
        });
    }

    // Create a single todo element
    createTodoElement(todo) {
        const isOverdue = todo.isOverdue();
        const dueDateText = DateUtils.formatRelativeDate(todo.dueDate);
        
        const todoElement = DOMUtils.createElementWithHTML('div',
            `todo-item ${todo.priority} ${todo.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''}`,
            `
                <div class="todo-header">
                    <div class="todo-title-section">
                        <h3 class="todo-title">${this.escapeHtml(todo.title)}</h3>
                        <div class="todo-due-date ${isOverdue && !todo.completed ? 'overdue-text' : ''}">
                            ${isOverdue && !todo.completed ? '⚠️ ' : ''}
                            ${dueDateText}
                        </div>
                    </div>
                    <span class="todo-priority priority-${todo.priority}">${todo.priority}</span>
                </div>
                
                ${todo.description ? `<div class="todo-description">${this.escapeHtml(todo.description)}</div>` : ''}
                
                ${todo.notes ? `
                    <div class="todo-notes">
                        <strong>Notes:</strong> ${this.escapeHtml(todo.notes)}
                    </div>
                ` : ''}
                
                <div class="todo-actions">
                    <label class="checkbox-label">
                        <input type="checkbox" 
                               class="todo-checkbox" 
                               ${todo.completed ? 'checked' : ''}
                               onchange="toggleTodoComplete(${todo.id})">
                        <span>${todo.completed ? 'Completed' : 'Mark Complete'}</span>
                    </label>
                    <button class="btn btn-secondary btn-small" onclick="editTodo(${todo.id})">Edit</button>
                    <button class="btn btn-danger btn-small" onclick="deleteTodo(${todo.id})">Delete</button>
                </div>
            `
        );

        return todoElement;
    }

    // Render empty state message
    renderEmptyState(message) {
        DOMUtils.clearContainer('todoList');
        const emptyState = DOMUtils.createElementWithHTML('div', 'empty-state', `
            <div class="empty-icon">📝</div>
            <h3>No Todos</h3>
            <p>${message}</p>
        `);
        DOMUtils.appendToContainer('todoList', emptyState);
    }

    // Show modal for creating new todo
    showNewTodoModal() {
        this.editingTodoId = null;
        
        // Update modal title and button
        DOMUtils.setText('todoModalTitle', 'New Todo');
        DOMUtils.setText('todoSubmitBtn', 'Create Todo');
        
        // Reset form
        DOMUtils.resetForm('todoForm');
        DOMUtils.clearAllFieldErrors('todoForm');
        
        // Set default due date to today
        document.getElementById('todoDueDate').value = DateUtils.getTodayString();
        
        // Set default priority
        document.getElementById('todoPriority').value = 'medium';
        
        // Show modal
        DOMUtils.showModal('todoModal');
    }

    // Hide todo modal
    hideTodoModal() {
        DOMUtils.hideModal('todoModal');
        DOMUtils.resetForm('todoForm');
        DOMUtils.clearAllFieldErrors('todoForm');
        this.editingTodoId = null;
    }

    // Show modal for editing existing todo
    editTodo(todoId) {
        const todo = this.app.getTodo(todoId);
        
        if (!todo) {
            NotificationUtils.showError('Todo not found');
            return;
        }

        this.editingTodoId = todoId;
        
        // Update modal title and button
        DOMUtils.setText('todoModalTitle', 'Edit Todo');
        DOMUtils.setText('todoSubmitBtn', 'Update Todo');
        
        // Pre-fill form with todo data
        DOMUtils.setFormData('todoForm', {
            todoTitle: todo.title,
            todoDescription: todo.description,
            todoDueDate: todo.dueDate,
            todoPriority: todo.priority,
            todoNotes: todo.notes
        });
        
        // Clear any previous errors
        DOMUtils.clearAllFieldErrors('todoForm');
        
        // Show modal
        DOMUtils.showModal('todoModal');
    }

    // Delete a todo with confirmation
    deleteTodo(todoId) {
        const todo = this.app.getTodo(todoId);
        
        if (!todo) {
            NotificationUtils.showError('Todo not found');
            return;
        }

        // Confirm deletion
        if (!confirm(`Are you sure you want to delete "${todo.title}"?`)) {
            return;
        }

        try {
            this.app.deleteTodo(todoId);
            NotificationUtils.showSuccess(`"${todo.title}" deleted successfully`);
            this.renderTodos();
        } catch (error) {
            NotificationUtils.showError(`Failed to delete todo: ${error.message}`);
        }
    }

    // Toggle todo completion status
    toggleTodoComplete(todoId) {
        try {
            const todo = this.app.toggleTodoComplete(todoId);
            
            if (todo.completed) {
                NotificationUtils.showSuccess(`"${todo.title}" marked as complete! 🎉`);
            } else {
                NotificationUtils.show(`"${todo.title}" marked as incomplete`, 'info');
            }
            
            this.renderTodos();
        } catch (error) {
            NotificationUtils.showError(`Failed to update todo: ${error.message}`);
        }
    }

    // Handle todo form submission (create or update)
    handleTodoSubmit(e) {
        // Clear previous errors
        DOMUtils.clearAllFieldErrors('todoForm');
        
        // Get form data
        const formData = DOMUtils.getFormData('todoForm');
        
        // Validate form
        if (!this.validateTodoForm(formData)) {
            return;
        }

        try {
            if (this.editingTodoId) {
                // Update existing todo
                this.app.updateTodo(this.editingTodoId, {
                    title: formData.todoTitle.trim(),
                    description: formData.todoDescription.trim(),
                    dueDate: formData.todoDueDate,
                    priority: formData.todoPriority,
                    notes: formData.todoNotes.trim()
                });
                
                NotificationUtils.showSuccess(`"${formData.todoTitle}" updated successfully`);
            } else {
                // Create new todo
                this.app.createTodo(
                    formData.todoTitle.trim(),
                    formData.todoDescription.trim(),
                    formData.todoDueDate,
                    formData.todoPriority,
                    formData.todoNotes.trim()
                );
                
                NotificationUtils.showSuccess(`"${formData.todoTitle}" created successfully`);
            }

            // Close modal and refresh UI
            this.hideTodoModal();
            this.renderTodos();
            
        } catch (error) {
            NotificationUtils.showError(error.message);
        }
    }

    // Validate todo form data
    validateTodoForm(formData) {
        let isValid = true;

        // Validate title
        if (!formData.todoTitle || formData.todoTitle.trim() === '') {
            DOMUtils.showFieldError('todoTitle', 'Title is required');
            isValid = false;
        } else if (formData.todoTitle.trim().length > 100) {
            DOMUtils.showFieldError('todoTitle', 'Title must be less than 100 characters');
            isValid = false;
        }

        // Validate due date
        if (!formData.todoDueDate) {
            DOMUtils.showFieldError('todoDueDate', 'Due date is required');
            isValid = false;
        }

        // Validate description length
        if (formData.todoDescription && formData.todoDescription.length > 500) {
            DOMUtils.showFieldError('todoDescription', 'Description must be less than 500 characters');
            isValid = false;
        }

        // Validate notes length
        if (formData.todoNotes && formData.todoNotes.length > 1000) {
            DOMUtils.showFieldError('todoNotes', 'Notes must be less than 1000 characters');
            isValid = false;
        }

        return isValid;
    }

    // Escape HTML to prevent XSS attacks
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Get statistics for current project
    getProjectStatistics() {
        const project = this.app.getCurrentProject();
        if (!project) return null;

        const todos = project.todos;
        const completed = todos.filter(t => t.completed).length;
        const overdue = todos.filter(t => t.isOverdue() && !t.completed).length;
        const today = todos.filter(t => DateUtils.isToday(t.dueDate) && !t.completed).length;

        return {
            total: todos.length,
            completed: completed,
            incomplete: todos.length - completed,
            overdue: overdue,
            dueToday: today,
            completionRate: todos.length > 0 ? Math.round((completed / todos.length) * 100) : 0
        };
    }

    // Render project statistics (optional feature)
    renderStatistics() {
        const stats = this.getProjectStatistics();
        if (!stats) return;

        const statsContainer = document.getElementById('projectStats');
        if (!statsContainer) return;

        statsContainer.innerHTML = `
            <div class="stat-item">
                <span class="stat-value">${stats.total}</span>
                <span class="stat-label">Total</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${stats.completed}</span>
                <span class="stat-label">Completed</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${stats.overdue}</span>
                <span class="stat-label">Overdue</span>
            </div>
            <div class="stat-item">
                <span class="stat-value">${stats.completionRate}%</span>
                <span class="stat-label">Complete</span>
            </div>
        `;
    }
}
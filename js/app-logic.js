// app-logic.js - Main application logic
import { Todo } from './todo.js';
import { Project } from './project.js';
import { StorageManager } from './storage.js';

export class TodoApp {
    constructor() {
        this.projects = [];
        this.currentProjectId = null;
        this.storageManager = new StorageManager();
        this.observers = []; // For potential future event system
        
        this.loadFromStorage();
        this.init();
    }

    // Initialize the application
    init() {
        // Create default project if none exist
        if (this.projects.length === 0) {
            this.createProject('Default Project');
        }
        
        // Set current project if none selected
        if (!this.currentProjectId || !this.getProject(this.currentProjectId)) {
            this.currentProjectId = this.projects[0].id;
        }
        
        // Check storage availability
        if (!StorageManager.isStorageAvailable()) {
            console.warn('localStorage is not available. Data will not persist.');
        }
    }

    // Project management methods
    createProject(name) {
        if (!name || name.trim() === '') {
            throw new Error('Project name cannot be empty');
        }
        
        const project = new Project(name.trim());
        this.projects.push(project);
        this.saveToStorage();
        
        console.log(`Created project: ${project.name}`);
        return project;
    }

    deleteProject(projectId) {
        if (this.projects.length <= 1) {
            throw new Error('Cannot delete the last project');
        }
        
        const projectIndex = this.projects.findIndex(p => p.id === projectId);
        if (projectIndex === -1) {
            throw new Error('Project not found');
        }
        
        const deletedProject = this.projects.splice(projectIndex, 1)[0];
        
        // If we're deleting the current project, switch to the first available
        if (this.currentProjectId === projectId) {
            this.currentProjectId = this.projects[0].id;
        }
        
        this.saveToStorage();
        console.log(`Deleted project: ${deletedProject.name}`);
        return deletedProject;
    }

    getProject(projectId) {
        return this.projects.find(p => p.id === projectId);
    }

    getCurrentProject() {
        return this.getProject(this.currentProjectId);
    }

    setCurrentProject(projectId) {
        const project = this.getProject(projectId);
        if (!project) {
            throw new Error('Project not found');
        }
        
        this.currentProjectId = projectId;
        this.saveToStorage();
        return project;
    }

    // Todo management methods
    createTodo(title, description, dueDate, priority, notes = '') {
        if (!title || title.trim() === '') {
            throw new Error('Todo title cannot be empty');
        }
        
        if (!dueDate) {
            throw new Error('Due date is required');
        }
        
        const validPriorities = ['low', 'medium', 'high'];
        if (!validPriorities.includes(priority)) {
            throw new Error('Invalid priority level');
        }
        
        const todo = new Todo(
            title.trim(),
            description.trim(),
            dueDate,
            priority,
            notes.trim()
        );
        
        const currentProject = this.getCurrentProject();
        if (!currentProject) {
            throw new Error('No current project selected');
        }
        
        currentProject.addTodo(todo);
        this.saveToStorage();
        
        console.log(`Created todo: ${todo.title}`);
        return todo;
    }

    updateTodo(todoId, updates) {
        const currentProject = this.getCurrentProject();
        if (!currentProject) {
            throw new Error('No current project selected');
        }
        
        const todo = currentProject.getTodo(todoId);
        if (!todo) {
            throw new Error('Todo not found');
        }
        
        // Validate updates
        if (updates.title !== undefined && updates.title.trim() === '') {
            throw new Error('Todo title cannot be empty');
        }
        
        if (updates.priority !== undefined) {
            const validPriorities = ['low', 'medium', 'high'];
            if (!validPriorities.includes(updates.priority)) {
                throw new Error('Invalid priority level');
            }
        }
        
        // Apply updates
        const sanitizedUpdates = { ...updates };
        if (sanitizedUpdates.title) sanitizedUpdates.title = sanitizedUpdates.title.trim();
        if (sanitizedUpdates.description) sanitizedUpdates.description = sanitizedUpdates.description.trim();
        if (sanitizedUpdates.notes) sanitizedUpdates.notes = sanitizedUpdates.notes.trim();
        
        todo.updateTodo(sanitizedUpdates);
        this.saveToStorage();
        
        console.log(`Updated todo: ${todo.title}`);
        return todo;
    }

    deleteTodo(todoId) {
        const currentProject = this.getCurrentProject();
        if (!currentProject) {
            throw new Error('No current project selected');
        }
        
        const todo = currentProject.getTodo(todoId);
        if (!todo) {
            throw new Error('Todo not found');
        }
        
        currentProject.removeTodo(todoId);
        this.saveToStorage();
        
        console.log(`Deleted todo: ${todo.title}`);
        return todo;
    }

    toggleTodoComplete(todoId) {
        const currentProject = this.getCurrentProject();
        if (!currentProject) {
            throw new Error('No current project selected');
        }
        
        const todo = currentProject.getTodo(todoId);
        if (!todo) {
            throw new Error('Todo not found');
        }
        
        todo.toggleComplete();
        this.saveToStorage();
        
        console.log(`Toggled todo completion: ${todo.title} - ${todo.completed ? 'completed' : 'incomplete'}`);
        return todo;
    }

    getTodo(todoId) {
        const currentProject = this.getCurrentProject();
        return currentProject ? currentProject.getTodo(todoId) : null;
    }

    // Storage methods
    saveToStorage() {
        return this.storageManager.saveData(this.projects, this.currentProjectId);
    }

    loadFromStorage() {
        const data = this.storageManager.loadData();
        
        if (data) {
            this.projects = data.projects;
            this.currentProjectId = data.currentProjectId;
            console.log(`Loaded ${this.projects.length} projects from storage`);
        } else {
            console.log('No data loaded from storage, starting fresh');
        }
    }

    clearAllData() {
        this.projects = [];
        this.currentProjectId = null;
        this.storageManager.clearData();
        this.init(); // Reinitialize with default project
        console.log('All data cleared');
    }

    // Data export/import
    exportData() {
        return this.storageManager.exportData();
    }

    importData(data) {
        const success = this.storageManager.importData(data);
        if (success) {
            this.loadFromStorage();
            return true;
        }
        return false;
    }

    // Statistics and utility methods
    getStatistics() {
        const stats = {
            totalProjects: this.projects.length,
            totalTodos: 0,
            completedTodos: 0,
            overdueTodos: 0,
            todaysTodos: 0,
            priorityBreakdown: { high: 0, medium: 0, low: 0 }
        };
        
        const today = new Date().toISOString().split('T')[0];
        
        this.projects.forEach(project => {
            project.todos.forEach(todo => {
                stats.totalTodos++;
                if (todo.completed) stats.completedTodos++;
                if (todo.isOverdue()) stats.overdueTodos++;
                if (todo.dueDate === today) stats.todaysTodos++;
                stats.priorityBreakdown[todo.priority]++;
            });
        });
        
        return stats;
    }

    searchTodos(query) {
        const results = [];
        const searchTerm = query.toLowerCase().trim();
        
        if (!searchTerm) return results;
        
        this.projects.forEach(project => {
            project.todos.forEach(todo => {
                if (todo.title.toLowerCase().includes(searchTerm) ||
                    todo.description.toLowerCase().includes(searchTerm) ||
                    todo.notes.toLowerCase().includes(searchTerm)) {
                    results.push({
                        todo: todo,
                        project: project
                    });
                }
            });
        });
        
        return results;
    }
}
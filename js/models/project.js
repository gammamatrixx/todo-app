import { Todo } from "./todo";

export class Project {
    constructor(name) {
        this.id = Date.now() + Math.random();
        this.name = name;
        this.todos = [];
        this.createdAt = new Date();
    }

    addTodo(todo) {
        this.todos.push(todo);
    }

    removeTodo(todoId) {
        this.todos = this.todos.filter(todo => todo.id !== todoId);
    }

    getTodo(todoId) {
        return this.todos.find(todo => todo.id === todoId);
    }

    getTodoCount() {
        return this.todos.length;
    }

    getCompletedCount() {
        return this.todos.filter(todo => todo.completed).length;
    }

    getIncompleteTodos() {
        return this.todos.filter(todo => !todo.completed);
    }

    getCompletedTodos() {
        return this.todos.filter(todo => todo.completed);
    }

    getSortedTodos(){           // need explanation
        // Sort todos: incomplete first, then by priority, then by due date
        return this.todos.sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1;
            }
            
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            
            return new Date(a.dueDate) - new Date(b.dueDate);
        });
    }

    // Static method to create Project from JSON (for localStorage)
    static fromJSON(data) {
        const project = new Project(data.name);
        project.id = data.id;
        project.createdAt = new Date(data.createdAt);
        project.todos = data.todos.map(todoData => Todo.fromJSON(todoData));
        return project;
    }

    // Convert to JSON for storage
    toJSON() {
        return {
            id: this.id,
            name: this.name,
            createdAt: this.createdAt,
            todos: this.todos.map(todo => todo.toJSON())
        };
    }
}
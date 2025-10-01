export class Todo{
    constructor(title, description, dueDate, priority, notes = '', checklist = []){
        this.id = Date.now() + Math.random();
        this.title = title;
        this.description = description;
        this.dueDate = dueDate;
        this.priority = priority;
        this.notes = notes;
        this.checklist = checklist;
        this.completed = false;
        this.createdAt = new Date();            // why new date?
    }

    toggleComplete(){
        this.completed = !this.completed;
    }

    updateTodo(updates){
        Object.assign(this, updates);
    }

    isOverdue(){
        const today = new Date();
        return new Date(this.dueDate) < today && !this.completed;
    }

    // Static method to create Todo from JSON (for localStorage)
    static fromJSON(data){                  // why static?
        const todo = new Todo(
            data.title,
            data.description,
            data.dueDate,
            data.priority,
            data.notes
        );

        todo.id = data.id;
        todo.completed = data.completed;
        todo.createdAt = new Date(data.createdAt);

        return todo;
    }

    toJSON(){
        return{
            id: this.id,
            title: this.title,
            description: this.description,
            dueDate: this.dueDate,
            priority: this.priority,
            notes: this.notes,
            checklist: this.checklist,
            completed: this.completed,
            createdAt: this.createdAt
        }
    }
}
import {Project} from '../models/project.js'

export class storageManager{
    constructor(storageKey = 'todoApp'){
        this.storageKey = storageKey;
    }

    saveData(projects, currentProjectId) {
        try{
            const data = {
                projects: projects.map(project => project.toJSON()),
                currentProjectId: currentProjectId,
                lastSaved: new Date().toISOString()   //WHY?
            };
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            console.log('Saved data to localStorage');
            return true;
        } catch (error) {
            console.error('Failed to save data to localStorage:', error);
            return false;
        }
    }

    loadData(){
        try {
            const data = localStorage.getItem(this.storageKey);
            if (!data) {
                console.log("No data found in localStorage");
                return null;
            }
            const parsed = JSON.parse(data);

            // Validate data structure
            if(!parsed.projects || !Array.isArray(parsed.projects) || !parsed.currentProjectId || typeof parsed.currentProjectId !== 'number') {
                console.log("Invalid data structure in localStorage");
                return null;
            }

            const projects = parsed.projects.map(projectData => Project.fromJSON(projectData));
            console.log('Loaded ${projects.length} projects from localStorage');
            return {
                projects: projects, 
                currentProjectId: parsed.currentProjectId,
                lastSaved: parsed.lastSaved
            };
        } catch (error) {
            console.error('Failed to load data from localStorage:', error);
            return null;
        }
    }

    clearData(){
        try{
            localStorage.removeItem(this.storageKey);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Failed to clear data from localStorage:', error);
            return null;
        }
    }

    exportData(){
        try{
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Failed to export data from localStorage:', error);
            return null;
        }
    }

    importData(data){
        try{
            // Validate imported data
            if(!data.projects || !Array.isArray(data.projects) || !data.currentProjectId || typeof data.currentProjectId !== 'number') {
                console.log("Invalid data structure in localStorage");
                return null;
            }
            localStorage.setItem(this.storageKey, JSON.stringify(data));
            console.log('Imported data to localStorage');
            return true;
        } catch (error) {
            console.error('Failed to import data to localStorage:', error);
            return false;
        }
    }

    static isStorageAvailable(){
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (error) {
            return false;
        }
    }
}
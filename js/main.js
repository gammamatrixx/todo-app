// main.js - Application entry point
import { TodoApp } from './app-logic.js';
import { UIManager } from './ui/ui-manager.js';
import { StorageManager } from './services/storage.js';
import { NotificationUtils } from './utils/dom-utils.js';

// Main application class that ties everything together
class App {
    constructor() {
        this.todoApp = null;
        this.uiManager = null;
        this.init();
    }

    // Initialize the application
    async init() {
        try {
            console.log('🚀 Initializing Todo Application...');
            
            // Check if localStorage is available
            if (!StorageManager.isStorageAvailable()) {
                console.warn('⚠️ localStorage is not available. Data will not persist.');
                this.showStorageWarning();
            }

            // Initialize core application logic
            this.todoApp = new TodoApp();
            console.log('✓ Application logic initialized');

            // Initialize UI manager
            this.uiManager = new UIManager(this.todoApp);
            console.log('✓ UI initialized');

            // Setup additional features
            this.setupAdditionalFeatures();

            // Setup global error handler
            this.setupErrorHandler();

            // Show welcome message for first-time users
            this.uiManager.initializeFirstTimeUser();

            // Make app accessible globally for debugging
            window.app = this.todoApp;
            window.ui = this.uiManager;

            console.log('✅ Todo Application ready!');
            console.log('💡 Tip: Access app logic with window.app and UI with window.ui');

        } catch (error) {
            console.error('❌ Failed to initialize application:', error);
            this.showFatalError(error);
        }
    }

    // Setup additional features (settings, export/import, etc.)
    setupAdditionalFeatures() {
        // Export data button
        const exportBtn = document.getElementById('exportDataBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.uiManager.exportData();
            });
        }

        // Import data button
        const importBtn = document.getElementById('importDataBtn');
        if (importBtn) {
            importBtn.addEventListener('click', () => {
                this.uiManager.importData();
            });
        }

        // Clear all data button
        const clearBtn = document.getElementById('clearDataBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.uiManager.clearAllData();
            });
        }

        // About/Help button
        const aboutBtn = document.getElementById('aboutBtn');
        if (aboutBtn) {
            aboutBtn.addEventListener('click', () => {
                this.uiManager.showAboutModal();
            });
        }

        // Settings button
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                this.showSettings();
            });
        }

        // Search functionality
        this.uiManager.setupSearch();

        // Theme toggle (if implemented)
        this.setupThemeToggle();

        console.log('✓ Additional features setup complete');
    }

    // Setup global error handler
    setupErrorHandler() {
        window.addEventListener('error', (event) => {
            console.error('Global error caught:', event.error);
            NotificationUtils.showError('An unexpected error occurred. Please refresh the page.');
        });

        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            NotificationUtils.showError('An unexpected error occurred.');
        });
    }

    // Show warning if localStorage is not available
    showStorageWarning() {
        const warning = document.createElement('div');
        warning.className = 'storage-warning';
        warning.innerHTML = `
            <div class="warning-content">
                <strong>⚠️ Warning:</strong> localStorage is not available. 
                Your data will not be saved when you close this page.
                <button onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;
        document.body.insertBefore(warning, document.body.firstChild);
    }

    // Show fatal error screen
    showFatalError(error) {
        document.body.innerHTML = `
            <div class="fatal-error">
                <h1>😔 Oops! Something went wrong</h1>
                <p>The application failed to initialize.</p>
                <pre>${error.message}</pre>
                <button onclick="location.reload()">Reload Page</button>
            </div>
        `;
    }

    // Show settings modal
    showSettings() {
        const settingsContent = `
            <h3>Settings</h3>
            <div class="settings-section">
                <h4>Data Management</h4>
                <button class="btn btn-secondary" onclick="ui.exportData()">
                    📥 Export Data
                </button>
                <button class="btn btn-secondary" onclick="ui.importData()">
                    📤 Import Data
                </button>
                <button class="btn btn-danger" onclick="ui.clearAllData()">
                    🗑️ Clear All Data
                </button>
            </div>
            
            <div class="settings-section">
                <h4>Appearance</h4>
                <label>
                    <input type="checkbox" id="darkModeToggle"> Dark Mode
                </label>
            </div>
            
            <div class="settings-section">
                <h4>Statistics</h4>
                <div id="settingsStats"></div>
            </div>
            
            <div class="settings-actions">
                <button class="btn btn-secondary" onclick="DOMUtils.hideModal('settingsModal')">Close</button>
            </div>
        `;

        let settingsModal = document.getElementById('settingsModal');
        
        if (!settingsModal) {
            settingsModal = document.createElement('div');
            settingsModal.id = 'settingsModal';
            settingsModal.className = 'modal';
            settingsModal.innerHTML = `<div class="modal-content">${settingsContent}</div>`;
            document.body.appendChild(settingsModal);

            // Close on outside click
            settingsModal.addEventListener('click', (e) => {
                if (e.target.classList.contains('modal')) {
                    settingsModal.style.display = 'none';
                }
            });
        } else {
            settingsModal.querySelector('.modal-content').innerHTML = settingsContent;
        }

        // Update statistics in settings
        const stats = this.todoApp.getStatistics();
        const statsContainer = document.getElementById('settingsStats');
        if (statsContainer) {
            statsContainer.innerHTML = `
                <p><strong>Total Projects:</strong> ${stats.totalProjects}</p>
                <p><strong>Total Todos:</strong> ${stats.totalTodos}</p>
                <p><strong>Completed:</strong> ${stats.completedTodos}</p>
                <p><strong>Overdue:</strong> ${stats.overdueTodos}</p>
                <p><strong>Due Today:</strong> ${stats.todaysTodos}</p>
            `;
        }

        settingsModal.style.display = 'flex';
    }

    // Setup theme toggle
    setupThemeToggle() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);

        // Listen for theme toggle changes
        document.addEventListener('change', (e) => {
            if (e.target.id === 'darkModeToggle') {
                const theme = e.target.checked ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', theme);
                localStorage.setItem('theme', theme);
                NotificationUtils.show(`${theme === 'dark' ? '🌙' : '☀️'} ${theme.charAt(0).toUpperCase() + theme.slice(1)} mode enabled`, 'info');
            }
        });

        // Set initial checkbox state
        const darkModeToggle = document.getElementById('darkModeToggle');
        if (darkModeToggle) {
            darkModeToggle.checked = savedTheme === 'dark';
        }
    }

    // Reload application (useful for debugging)
    reload() {
        console.log('🔄 Reloading application...');
        this.uiManager.render();
        NotificationUtils.showSuccess('Application reloaded');
    }

    // Get application info
    getInfo() {
        return {
            version: '1.0.0',
            stats: this.todoApp.getStatistics(),
            uiState: this.uiManager.getUIState(),
            storageAvailable: StorageManager.isStorageAvailable()
        };
    }
}

// Initialize application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.todoApplication = new App();
    });
} else {
    // DOM is already ready
    window.todoApplication = new App();
}

// Export for module usage
export default App;
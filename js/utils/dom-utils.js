export class DOMUtils {
    static createElement(tag, className = '', textContent = '') {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (textContent) element.textContent = textContent;
        return element;
    }

    static createElementWithHTML(tag, className = '', innerHTML = '') {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (innerHTML) element.innerHTML = innerHTML;
        return element;
    }

    // FORM Utilities
    static getFormData(formId) {
        const form = document.getElementById(formId);
        const formData = new FormData(form);
        const data = {};
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }
        return data;
    }

    static setFormData(formId, data){
        const form = document.getElementById(formId);
        Object.keys(data).forEach(key => {
            const element = form.querySelector(`[name="${key}"], #${key}`);
            if (element){
                if(element.type === 'checkbox'){
                    element.checked = data[key];
                } else {
                    element.value = data[key] || '';
                }
            }
        });
    }

    static resetForm(formId){
        const form = document.getElementById(formId);
        if (form) form.reset();
    }

    // Modal Utilities
    static showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal){
            modal.style.display = 'flex';

            // Focus first input
            const firstInput = modal.querySelector('input, textarea, select');
            if (firstInput) firstInput.focus();
        } 
    }

    static hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.style.display = 'none';
    }

    static setupModalCloseOnOutsideClick(modalId){                  // EXPLAIN
        const modal = document.getElementById(modalId);
        if (modal){
            modal.addEventListener('click', (e) => {
                if (e.target.classList.contains('modal')) {
                    DOMUtils.hideModal(modalId);
                }
            });
        }
    }

    // List utilities
    static clearContainer(containerId) {
        const container = document.getElementById(containerId);
        if (container) container.innerHTML = '';
    }

    static appendToContainer(containerId, element) {
        const container = document.getElementById(containerId);
        if (container && element) container.appendChild(element);
    }


    // Event utilities
    static addEventListener(element, event, handler) {
        if (element && typeof handler === 'function') {
            element.addEventListener(event, handler);
        }
    }

    static addClickHandler(elementId, handler) {
        const element = document.getElementById(elementId);
        this.addEventListenerSafe(element, 'click', handler);
    }

    static addSubmitHandler(formId, handler) {
        const form = document.getElementById(formId);
        this.addEventListenerSafe(form, 'submit', (e) => {
            e.preventDefault();
            handler(e);
        });
    }

    // Utility methods
    static toggleClass(elementId, className) {
        const element = document.getElementById(elementId);
        if (element) element.classList.toggle(className);
    }

    static addClass(elementId, className) {
        const element = document.getElementById(elementId);
        if (element) element.classList.add(className);
    }

    static removeClass(elementId, className) {
        const element = document.getElementById(elementId);
        if (element) element.classList.remove(className);
    }

    static setText(elementId, text) {
        const element = document.getElementById(elementId);
        if (element) element.textContent = text;
    }

    static setHTML(elementId, html) {
        const element = document.getElementById(elementId);
        if (element) element.innerHTML = html;
    }

    // Animation utilities
    static fadeIn(element, duration = 300) {
        element.style.opacity = '0';
        element.style.display = 'block';
        
        const start = performance.now();
        
        function animate(currentTime) {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            
            element.style.opacity = progress;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }
        
        requestAnimationFrame(animate);
    }

    static fadeOut(element, duration = 300) {
        const start = performance.now();
        const startOpacity = parseFloat(getComputedStyle(element).opacity) || 1;
        
        function animate(currentTime) {
            const elapsed = currentTime - start;
            const progress = Math.min(elapsed / duration, 1);
            
            element.style.opacity = startOpacity * (1 - progress);
            
            if (progress >= 1) {
                element.style.display = 'none';
            } else {
                requestAnimationFrame(animate);
            }
        }
        
        requestAnimationFrame(animate);
    }

    // Validation utilities
    static showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        
        // Remove existing error
        this.clearFieldError(fieldId);
        
        // Add error styling
        field.classList.add('error');
        
        // Create error message
        const errorElement = this.createElement('div', 'field-error', message);
        field.parentNode.insertBefore(errorElement, field.nextSibling);
    }

    static clearFieldError(fieldId) {
        const field = document.getElementById(fieldId);
        if (!field) return;
        
        field.classList.remove('error');
        
        const errorElement = field.parentNode.querySelector('.field-error');
        if (errorElement) {
            errorElement.remove();
        }
    }

    static clearAllFieldErrors(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        container.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
        container.querySelectorAll('.field-error').forEach(el => el.remove());
    }
}

// Date formatting utilities
export class DateUtils {
    static formatDate(date, options = {}) {
        const defaultOptions = {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        };
        
        const formatOptions = { ...defaultOptions, ...options };
        return new Date(date).toLocaleDateString('en-US', formatOptions);
    }

    static formatRelativeDate(date) {
        const now = new Date();
        const targetDate = new Date(date);
        const diffInDays = Math.floor((targetDate - now) / (1000 * 60 * 60 * 24));
        
        if (diffInDays === 0) return 'Today';
        if (diffInDays === 1) return 'Tomorrow';
        if (diffInDays === -1) return 'Yesterday';
        if (diffInDays > 0) return `In ${diffInDays} days`;
        if (diffInDays < 0) return `${Math.abs(diffInDays)} days ago`;
        
        return this.formatDate(date);
    }

    static isOverdue(date) {
        const today = new Date();
        const targetDate = new Date(date);
        today.setHours(0, 0, 0, 0);
        targetDate.setHours(0, 0, 0, 0);
        return targetDate < today;
    }

    static isToday(date) {
        const today = new Date();
        const targetDate = new Date(date);
        return today.toDateString() === targetDate.toDateString();
    }

    static isTomorrow(date) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const targetDate = new Date(date);
        return tomorrow.toDateString() === targetDate.toDateString();
    }

    static getTodayString() {
        return new Date().toISOString().split('T')[0];
    }
}

// Notification utilities
export class NotificationUtils {
    static show(message, type = 'info', duration = 3000) {
        const notification = DOMUtils.createElement('div', `notification ${type}`, message);
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 500;
            z-index: 10000;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
        `;
        
        // Set background color based on type
        const colors = {
            info: '#3182ce',
            success: '#38a169',
            warning: '#d69e2e',
            error: '#e53e3e'
        };
        notification.style.backgroundColor = colors[type] || colors.info;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // Auto remove
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, duration);
        
        return notification;
    }

    static showSuccess(message) {
        return this.show(message, 'success');
    }

    static showError(message) {
        return this.show(message, 'error');
    }

    static showWarning(message) {
        return this.show(message, 'warning');
    }
} 
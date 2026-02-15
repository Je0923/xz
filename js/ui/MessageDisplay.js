class MessageDisplay {
    constructor(uiManager) {
        this.ui = uiManager;
        this.container = null;
        this.messages = [];
        this.maxMessages = 5;
    }
    
    initialize() {
        this.container = document.querySelector('.message-container');
        
        if (!this.container) {
            this.createContainer();
        }
    }
    
    createContainer() {
        this.container = document.createElement('div');
        this.container.className = 'message-container';
        this.container.style.cssText = `
            position: fixed;
            top: 80px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 1000;
            display: flex;
            flex-direction: column;
            gap: 8px;
            pointer-events: none;
        `;
        document.body.appendChild(this.container);
    }
    
    show(text, type = 'info', duration = 3000) {
        const message = this.createMessage(text, type);
        this.container.appendChild(message);
        this.messages.push(message);
        
        if (this.messages.length > this.maxMessages) {
            const oldMessage = this.messages.shift();
            this.removeMessage(oldMessage);
        }
        
        setTimeout(() => {
            this.removeMessage(message);
        }, duration);
        
        return message;
    }
    
    createMessage(text, type) {
        const message = document.createElement('div');
        message.className = `message message-${type} animate-slide-in`;
        
        const colors = {
            'info': 'rgba(59, 130, 246, 0.9)',
            'success': 'rgba(16, 185, 129, 0.9)',
            'warning': 'rgba(245, 158, 11, 0.9)',
            'error': 'rgba(239, 68, 68, 0.9)',
            'action': 'rgba(124, 58, 237, 0.9)'
        };
        
        message.style.cssText = `
            padding: 12px 24px;
            background: ${colors[type] || colors.info};
            color: white;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 500;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
            backdrop-filter: blur(10px);
        `;
        
        message.textContent = text;
        return message;
    }
    
    removeMessage(message) {
        message.classList.remove('animate-slide-in');
        message.classList.add('animate-fade-out');
        
        setTimeout(() => {
            if (message.parentNode) {
                message.parentNode.removeChild(message);
            }
            const index = this.messages.indexOf(message);
            if (index > -1) {
                this.messages.splice(index, 1);
            }
        }, 300);
    }
    
    clear() {
        this.messages.forEach(message => {
            this.removeMessage(message);
        });
        this.messages = [];
    }
    
    showTemporary(text, type = 'info', duration = 2000) {
        return this.show(text, type, duration);
    }
    
    showPersistent(text, type = 'info') {
        const message = this.createMessage(text, type);
        this.container.appendChild(message);
        this.messages.push(message);
        
        return {
            element: message,
            remove: () => this.removeMessage(message),
            update: (newText) => {
                message.textContent = newText;
            }
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = MessageDisplay;
}

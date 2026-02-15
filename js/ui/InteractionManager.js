class InteractionManager {
    constructor(gameEngine, uiManager) {
        this.engine = gameEngine;
        this.ui = uiManager;

        this.selectedRaiseAmount = 0;
        this.isProcessing = false;

        this._boundHandlers = {};
        this._timeouts = [];

        this.keyboardShortcuts = {
            'f': 'fold',
            'c': 'check',
            'a': 'call',
            'r': 'raise',
            'l': 'all_in',
            'Escape': 'pause'
        };
    }

    initialize() {
        this.setupActionButtons();
        this.setupRaiseSlider();
        this.setupQuickAmounts();
        this.setupKeyboardShortcuts();
        this.setupChatInput();
        this.setupQuickChat();
        this.setupChatToggle();
    }

    setupActionButtons() {
        const buttons = [
            { selector: '.btn-fold', action: 'fold' },
            { selector: '.btn-check', action: 'check' },
            { selector: '.btn-call', action: 'call' },
            { selector: '.btn-raise', action: 'raise', isRaise: true },
            { selector: '.btn-allin', action: 'all_in' }
        ];

        buttons.forEach(({ selector, action, isRaise }) => {
            const btn = document.querySelector(selector);
            if (btn) {
                const handler = isRaise
                    ? () => this.handleRaise()
                    : () => this.handleAction(action);
                btn.addEventListener('click', handler);
                this._boundHandlers[selector] = { element: btn, event: 'click', handler };
            }
        });
    }

    setupRaiseSlider() {
        const slider = document.querySelector('.slider');
        const sliderValue = document.querySelector('.slider-value');

        if (slider) {
            const inputHandler = (e) => {
                this.selectedRaiseAmount = parseInt(e.target.value);
                if (sliderValue) {
                    sliderValue.textContent = Helpers.formatChips(this.selectedRaiseAmount);
                }
            };

            slider.addEventListener('input', inputHandler);
            this._boundHandlers['#raise-slider-input'] = { element: slider, event: 'input', handler: inputHandler };

            const changeHandler = (e) => {
                this.selectedRaiseAmount = parseInt(e.target.value);
            };
            slider.addEventListener('change', changeHandler);
            this._boundHandlers['#raise-slider-input-change'] = { element: slider, event: 'change', handler: changeHandler };
        }
    }

    setupQuickAmounts() {
        const quickBtns = document.querySelectorAll('.quick-btn');

        quickBtns.forEach((btn, index) => {
            const handler = () => {
                const text = btn.textContent.trim();
                this.handleQuickAmount(text);
            };
            btn.addEventListener('click', handler);
            this._boundHandlers[`.quick-btn-${index}`] = { element: btn, event: 'click', handler };
        });
    }

    setupKeyboardShortcuts() {
        const handler = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }

            const action = this.keyboardShortcuts[e.key];

            if (action) {
                e.preventDefault();

                if (action === 'pause') {
                    this.togglePause();
                } else {
                    this.handleAction(action);
                }
            }
        };

        document.addEventListener('keydown', handler);
        this._boundHandlers['document-keydown'] = { element: document, event: 'keydown', handler };
    }

    setupChatInput() {
        const chatInput = document.querySelector('.chat-input');

        if (chatInput) {
            const handler = (e) => {
                if (e.key === 'Enter') {
                    const message = chatInput.value.trim();
                    if (message) {
                        this.sendChatMessage(message);
                        chatInput.value = '';
                    }
                }
            };
            chatInput.addEventListener('keypress', handler);
            this._boundHandlers['.chat-input'] = { element: chatInput, event: 'keypress', handler };
        }
    }

    setupQuickChat() {
        const quickChatBtns = document.querySelectorAll('.quick-chat-btn');

        quickChatBtns.forEach((btn, index) => {
            const handler = () => {
                const message = btn.textContent.trim();
                this.sendChatMessage(message);
            };
            btn.addEventListener('click', handler);
            this._boundHandlers[`.quick-chat-btn-${index}`] = { element: btn, event: 'click', handler };
        });
    }

    setupChatToggle() {
        const chatPanel = document.querySelector('.chat-panel');
        const chatHeader = document.getElementById('chat-header-toggle');
        const chatBtn = document.getElementById('btn-chat');

        const toggleChat = () => {
            if (!chatPanel) return;
            const isCollapsed = chatPanel.classList.toggle('collapsed');

            // Clear notification when expanding
            if (!isCollapsed) {
                chatPanel.classList.remove('has-new-message');
                if (chatBtn) chatBtn.classList.remove('has-new-message');
            }

            // Log toggle action to chat
            const msg = isCollapsed ? I18n.t('chat.closed') : I18n.t('chat.opened');
            this.addSystemChatMessage(msg);
        };

        if (chatHeader) {
            chatHeader.addEventListener('click', toggleChat);
            this._boundHandlers['#chat-header-toggle'] = { element: chatHeader, event: 'click', handler: toggleChat };
        }

        if (chatBtn) {
            const btnHandler = () => {
                if (chatPanel && chatPanel.classList.contains('collapsed')) {
                    toggleChat();
                } else if (chatPanel) {
                    toggleChat();
                }
            };
            chatBtn.addEventListener('click', btnHandler);
            this._boundHandlers['#btn-chat'] = { element: chatBtn, event: 'click', handler: btnHandler };
        }
    }

    addSystemChatMessage(text) {
        const chatMessages = document.querySelector('.chat-messages');
        if (!chatMessages) return;

        const messageElement = document.createElement('div');
        messageElement.className = 'chat-message system-msg animate-fade-in';
        messageElement.innerHTML = `
            <div class="sender">System</div>
            <div class="text">${this.escapeHtml(text)}</div>
        `;

        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    async handleAction(action, amount = 0) {
        if (this.isProcessing) return;

        const currentPlayer = this.engine.getCurrentPlayer();

        if (!currentPlayer || currentPlayer.isAI) {
            return;
        }

        this.isProcessing = true;

        try {
            if (action === 'call') {
                const validActions = this.engine.getValidActions(currentPlayer);
                const callAction = validActions.find(a => a.type === 'call');
                amount = callAction ? callAction.amount : 0;
            } else if (action === 'raise') {
                if (amount <= 0) {
                    const slider = document.querySelector('.slider');
                    amount = slider ? parseInt(slider.value) : this.selectedRaiseAmount;
                }
            }

            const result = this.engine.processAction(action, amount);

            if (result.error) {
                this.ui.showMessage(result.error, 'error');
            }
        } catch (error) {
            console.error('Action error:', error);
            this.ui.showMessage('An error occurred', 'error');
        } finally {
            this.isProcessing = false;
        }
    }

    handleRaise() {
        if (this.isProcessing) return;

        const currentPlayer = this.engine.getCurrentPlayer();

        if (!currentPlayer || currentPlayer.isAI) {
            return;
        }

        // Check if raise is a valid action
        const validActions = this.engine.getValidActions(currentPlayer);
        const raiseAction = validActions.find(a => a.type === 'raise');

        if (!raiseAction) {
            this.ui.showMessage('Raise is not available', 'warning');
            return;
        }

        const slider = document.querySelector('.slider');
        const raiseAmount = slider ? parseInt(slider.value) : this.selectedRaiseAmount;

        if (raiseAmount <= 0) {
            this.ui.showMessage('Please select a raise amount', 'warning');
            return;
        }

        // Clamp raise amount to valid range
        const clampedAmount = Math.max(raiseAction.minAmount, Math.min(raiseAmount, raiseAction.maxAmount));

        this.handleAction('raise', clampedAmount);
    }

    handleQuickAmount(text) {
        const potSize = this.engine.getPotAmount();
        const slider = document.querySelector('.slider');
        const sliderValue = document.querySelector('.slider-value');

        let amount;

        if (text.includes('1/2')) {
            amount = Math.floor(potSize * 0.5);
        } else if (text.includes('3/4')) {
            amount = Math.floor(potSize * 0.75);
        } else if (text === 'Pot') {
            amount = potSize;
        } else if (text.includes('2x')) {
            amount = potSize * 2;
        } else {
            return;
        }

        const currentPlayer = this.engine.getCurrentPlayer();
        if (currentPlayer) {
            const maxRaise = currentPlayer.chips + currentPlayer.currentBet;
            amount = Math.min(amount, maxRaise);
        }

        if (slider) {
            slider.value = amount;
            this.selectedRaiseAmount = amount;
        }

        if (sliderValue) {
            sliderValue.textContent = Helpers.formatChips(amount);
        }
    }

    togglePause() {
        if (this.engine.isPaused) {
            this.engine.resume();
            this.ui.showMessage('Game Resumed', 'info');
        } else {
            this.engine.pause();
            this.ui.showMessage('Game Paused', 'info');
        }
    }

    sendChatMessage(message) {
        const chatMessages = document.querySelector('.chat-messages');

        if (!chatMessages) return;

        const messageElement = document.createElement('div');
        messageElement.className = 'chat-message animate-fade-in';
        messageElement.innerHTML = `
            <div class="sender">You</div>
            <div class="text">${this.escapeHtml(message)}</div>
        `;

        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        const timeoutId = setTimeout(() => {
            this.simulateAIResponse(message);
        }, 1000 + Math.random() * 2000);
        this._timeouts.push(timeoutId);
    }

    simulateAIResponse(userMessage) {
        const responses = [
            'Nice hand!',
            'Good luck!',
            'gg',
            '👍',
            'Interesting play...',
            'Let\'s go!',
            '😊'
        ];

        const aiPlayers = this.engine.players.filter(p => p.isAI);
        if (aiPlayers.length === 0) return;

        const randomAI = aiPlayers[Math.floor(Math.random() * aiPlayers.length)];
        const randomResponse = responses[Math.floor(Math.random() * responses.length)];

        const chatMessages = document.querySelector('.chat-messages');
        if (!chatMessages) return;

        const messageElement = document.createElement('div');
        messageElement.className = 'chat-message animate-fade-in';
        messageElement.innerHTML = `
            <div class="sender">${randomAI.name}</div>
            <div class="text">${randomResponse}</div>
        `;

        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateButtonStates() {
        const currentPlayer = this.engine.getCurrentPlayer();
        const isHumanTurn = currentPlayer && !currentPlayer.isAI;

        const buttons = document.querySelectorAll('.action-buttons .btn');
        buttons.forEach(btn => {
            if (isHumanTurn) {
                btn.removeAttribute('disabled');
            } else {
                btn.setAttribute('disabled', 'disabled');
            }
        });

        if (isHumanTurn) {
            const validActions = this.engine.getValidActions(currentPlayer);
            this.showHideButtons(validActions);
        }
    }

    showHideButtons(validActions) {
        const checkBtn = document.querySelector('.btn-check');
        const callBtn = document.querySelector('.btn-call');

        const hasCheck = validActions.some(a => a.type === 'check');
        const hasCall = validActions.some(a => a.type === 'call');

        if (checkBtn) {
            checkBtn.style.display = hasCheck ? 'flex' : 'none';
        }

        if (callBtn) {
            callBtn.style.display = hasCall ? 'flex' : 'none';

            if (hasCall) {
                const callAction = validActions.find(a => a.type === 'call');
                const labelSpan = callBtn.querySelector('span:last-child');
                if (labelSpan && callAction) {
                    labelSpan.textContent = `Call ${Helpers.formatChips(callAction.amount)}`;
                }
            }
        }

        const raiseBtn = document.querySelector('.btn-raise');
        const raiseAction = validActions.find(a => a.type === 'raise');

        if (raiseBtn) {
            raiseBtn.disabled = !raiseAction;

            if (raiseAction) {
                const slider = document.querySelector('.slider');
                if (slider) {
                    slider.min = raiseAction.minAmount;
                    slider.max = raiseAction.maxAmount;
                    slider.value = raiseAction.minAmount;

                    const sliderValue = document.querySelector('.slider-value');
                    if (sliderValue) {
                        sliderValue.textContent = Helpers.formatChips(raiseAction.minAmount);
                    }
                }
            }
        }
    }

    enableInteraction() {
        this.isProcessing = false;
    }

    disableInteraction() {
        this.isProcessing = true;
    }

    destroy() {
        this._timeouts.forEach(id => clearTimeout(id));
        this._timeouts = [];

        Object.values(this._boundHandlers).forEach(({ element, event, handler }) => {
            if (element) {
                element.removeEventListener(event, handler);
            }
        });
        this._boundHandlers = {};
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = InteractionManager;
}

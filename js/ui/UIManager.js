class UIManager {
    constructor(gameEngine) {
        this.engine = gameEngine;
        this.tableRenderer = new TableRenderer(this);
        this.cardRenderer = new CardRenderer(this);
        this.playerPanel = new PlayerPanel(this);
        this.messageDisplay = new MessageDisplay(this);

        this.elements = {};
        this.buttons = {};
        this.isInitialized = false;
        this._eventHandlers = [];
        this._timeouts = [];
        this._currentWinnerData = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        const events = [
            { event: Constants.EVENTS.GAME_START, handler: (data) => this.onGameStart(data) },
            { event: Constants.EVENTS.ROUND_START, handler: (data) => this.onRoundStart(data) },
            { event: Constants.EVENTS.ROUND_END, handler: (data) => this.onRoundEnd(data) },
            { event: Constants.EVENTS.PHASE_CHANGE, handler: (data) => this.onPhaseChange(data) },
            { event: Constants.EVENTS.PLAYER_ACTION, handler: (data) => this.onPlayerAction(data) },
            { event: Constants.EVENTS.COMMUNITY_CARDS, handler: (data) => this.onCommunityCards(data) },
            { event: Constants.EVENTS.WINNER_DETERMINED, handler: (data) => this.onWinnerDetermined(data) },
            { event: Constants.EVENTS.BLIND_POSTED, handler: (data) => this.onBlindPosted(data) }
        ];

        events.forEach(({ event, handler }) => {
            this.engine.events.on(event, handler);
            this._eventHandlers.push({ event, handler });
        });
    }

    initialize() {
        this.cacheElements();
        this.tableRenderer.initialize();
        this.cardRenderer.initialize();
        this.playerPanel.initialize();
        this.messageDisplay.initialize();
        this.isInitialized = true;

        this.updateUI();
    }

    cacheElements() {
        this.elements = {
            gameContainer: document.querySelector('.game-container'),
            pokerTable: document.querySelector('.poker-table'),
            communityCards: document.querySelector('.community-cards'),
            potDisplay: document.querySelector('.pot-display'),
            potAmount: document.querySelector('.pot-amount'),

            actionButtons: document.querySelector('.action-buttons'),
            raiseSlider: document.querySelector('.slider'),
            raiseValue: document.querySelector('.slider-value'),
            quickAmounts: document.querySelector('.quick-amounts'),
            gameInfo: document.querySelector('.game-info'),
            chatPanel: document.querySelector('.chat-panel'),
            chatMessages: document.querySelector('.chat-messages'),
            chatInput: document.querySelector('.chat-input'),
            winnerHighlight: document.querySelector('.winner-highlight')
        };

        this.buttons = {
            fold: document.querySelector('.btn-fold'),
            check: document.querySelector('.btn-check'),
            call: document.querySelector('.btn-call'),
            raise: document.querySelector('.btn-raise'),
            allIn: document.querySelector('.btn-allin')
        };
    }

    updateUI() {
        if (!this.isInitialized) return;

        this.updatePot();
        this.updateCommunityCards();
        this.updatePlayers();

        if (this.engine.isRunning) {
            this.updateActionButtons();
        }

        this.updateGameInfo();

        // Re-apply winning highlights after re-render
        if (this._currentWinnerData) {
            this.highlightWinningCards(this._currentWinnerData);
        }
    }

    updatePot() {
        const pot = this.engine.getPotAmount();
        if (this.elements.potAmount) {
            this.elements.potAmount.textContent = Helpers.formatChips(pot);
        }
    }

    updateCommunityCards() {
        const cards = this.engine.getCommunityCards();
        if (this.elements.communityCards) {
            if (cards.length === 0) {
                this.elements.communityCards.style.display = 'none';
            } else {
                this.elements.communityCards.style.display = 'flex';
            }
        }
        this.cardRenderer.renderCommunityCards(cards);
    }

    updatePlayers() {
        this.playerPanel.render(this.engine.players);
    }

    updateActionButtons() {
        const currentPlayer = this.engine.getCurrentPlayer();
        const isHumanTurn = currentPlayer && !currentPlayer.isAI;

        if (!this.elements.actionButtons) return;

        const buttons = this.elements.actionButtons.querySelectorAll('.btn');
        buttons.forEach(btn => {
            btn.disabled = !isHumanTurn;
        });

        if (isHumanTurn) {
            const validActions = this.engine.getValidActions(currentPlayer);
            this.updateButtonStates(validActions);
        }
    }

    updateButtonStates(validActions) {
        const { fold, check, call, raise, allIn } = this.buttons;

        if (fold) {
            fold.disabled = !validActions.some(a => a.type === 'fold');
        }

        if (check) {
            const checkAction = validActions.find(a => a.type === 'check');
            check.style.display = checkAction ? 'flex' : 'none';
            check.disabled = !checkAction;
        }

        if (call) {
            const callAction = validActions.find(a => a.type === 'call');
            call.style.display = callAction ? 'flex' : 'none';
            if (callAction) {
                call.querySelector('span:last-child').textContent =
                    `Call ${Helpers.formatChips(callAction.amount)}`;
            }
            call.disabled = !callAction;
        }

        if (raise) {
            const raiseAction = validActions.find(a => a.type === 'raise');
            raise.disabled = !raiseAction;

            if (raiseAction && this.elements.raiseSlider) {
                this.elements.raiseSlider.min = raiseAction.minAmount;
                this.elements.raiseSlider.max = raiseAction.maxAmount;
                this.elements.raiseSlider.value = raiseAction.minAmount;
                this.updateRaiseValue(raiseAction.minAmount);
            }
        }

        if (allIn) {
            const allInAction = validActions.find(a => a.type === 'all_in');
            allIn.disabled = !allInAction;
            if (allInAction) {
                allIn.querySelector('span:last-child').textContent =
                    `All-In ${Helpers.formatChips(allInAction.amount)}`;
            }
        }
    }

    updateRaiseValue(value) {
        if (this.elements.raiseValue) {
            this.elements.raiseValue.textContent = Helpers.formatChips(value);
        }
    }

    updateGameInfo() {
        const phase = this.engine.getPhase();

        const phaseElement = document.querySelector('.game-phase');
        if (phaseElement) {
            phaseElement.textContent = I18n.getPhase(phase);
        }

        const handNumberEl = document.getElementById('hand-number');
        if (handNumberEl && this.engine.roundManager) {
            handNumberEl.textContent = this.engine.roundManager.handNumber || 1;
        }
    }



    onGameStart(data) {
        this.showMessage(I18n.t('msg.game_started'), 'info');
        this.updateUI();
    }

    onRoundStart(data) {
        this._currentWinnerData = null;
        this.clearWinningHighlights();
        const msg = I18n.t('msg.hand', { num: data.handNumber });
        this.showMessage(msg, 'info');
        this.addChatLog(msg, 'System');
        this.updateUI();
    }

    onRoundEnd(data) {
        if (data.winner) {
            const msg = I18n.t('msg.wins', { name: data.winner.name, amount: Helpers.formatChips(data.amount) });
            this.showMessage(msg, 'success');
            this.addChatLog(msg, 'System');
        }
    }

    onPhaseChange(data) {
        this.updateUI();
    }

    onPlayerAction(data) {
        const { player, action, amount } = data;
        const actionMessages = {
            'fold': I18n.t('msg.folds'),
            'check': I18n.t('msg.checks'),
            'call': I18n.t('msg.calls', { amount: Helpers.formatChips(amount) }),
            'raise': I18n.t('msg.raises', { amount: Helpers.formatChips(amount) }),
            'all_in': I18n.t('msg.all_in', { amount: Helpers.formatChips(amount) })
        };

        const actionText = `${player.name} ${actionMessages[action] || action}`;
        this.showMessage(actionText, 'action');
        this.addChatLog(actionText, player.name);
        this.updateUI();
    }

    onCommunityCards(data) {
        this.updateUI();
    }

    onWinnerDetermined(data) {
        if (data.winners && data.winners.length > 0) {
            const winner = data.winners[0];
            this._currentWinnerData = winner;
            this.showWinner(winner);
            this.highlightWinningCards(winner);
            this.addWinnerChatLog(winner);
        }
    }

    onBlindPosted(data) {
        const isSmall = data.type === 'small';
        const msgKey = isSmall ? 'msg.small_blind' : 'msg.big_blind';
        const msg = I18n.t(msgKey, { name: data.player.name, amount: Helpers.formatChips(data.amount) });
        this.showMessage(msg, 'info');
        this.addChatLog(msg, 'System');
    }

    addChatLog(text, sender = 'System') {
        const chatMessages = this.elements.chatMessages;
        if (!chatMessages) return;

        const messageElement = document.createElement('div');
        messageElement.className = 'chat-message ' + (sender === 'System' ? 'system-msg ' : '') + 'animate-fade-in';

        const senderDiv = document.createElement('div');
        senderDiv.className = 'sender';
        senderDiv.textContent = sender;

        const textDiv = document.createElement('div');
        textDiv.className = 'text';
        textDiv.textContent = text;

        messageElement.appendChild(senderDiv);
        messageElement.appendChild(textDiv);

        chatMessages.appendChild(messageElement);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Notify if chat panel is collapsed
        const chatPanel = this.elements.chatPanel;
        if (chatPanel && chatPanel.classList.contains('collapsed')) {
            chatPanel.classList.add('has-new-message');
            const chatBtn = document.getElementById('btn-chat');
            if (chatBtn) chatBtn.classList.add('has-new-message');
        }
    }

    showMessage(text, type = 'info') {
        this.messageDisplay.show(text, type);
    }

    showWinner(winnerData) {
        if (!this.elements.winnerHighlight) return;

        const winnerText = this.elements.winnerHighlight.querySelector('.winner-text');
        const winnerHand = this.elements.winnerHighlight.querySelector('.winner-hand');
        const winnerAmount = this.elements.winnerHighlight.querySelector('.winner-amount');

        if (winnerText) {
            winnerText.textContent = `🎉 ${winnerData.player.name}`;
        }
        if (winnerHand) {
            winnerHand.textContent = winnerData.description || '';
        }
        if (winnerAmount) {
            winnerAmount.textContent = `+${Helpers.formatChips(this.engine.getPotAmount())}`;
        }

        this.elements.winnerHighlight.classList.add('show', 'animate-winner');

        // Use configurable win wait time for display
        const winWait = (this._winWaitSeconds || 8) * 1000;
        const timeoutId = setTimeout(() => {
            if (this.elements.winnerHighlight) {
                this.elements.winnerHighlight.classList.remove('show', 'animate-winner');
            }
        }, winWait);
        this._timeouts.push(timeoutId);
    }

    highlightWinningCards(winnerData) {
        if (!winnerData.hand || !winnerData.hand.cards) return;

        const winningCards = winnerData.hand.cards;

        // Highlight matching community cards
        const communityCards = this.engine.getCommunityCards();
        const container = this.elements.communityCards;
        if (container) {
            const cardElements = container.querySelectorAll('.card');
            communityCards.forEach((cc, i) => {
                const isWinning = winningCards.some(wc =>
                    wc.rank === cc.rank && wc.suit === cc.suit
                );
                if (isWinning && cardElements[i]) {
                    cardElements[i].classList.add('winning-card');
                }
            });
        }

        // Highlight winner's hand cards in player-slot
        const winnerPlayer = winnerData.player;
        const playerIndex = this.engine.players.indexOf(winnerPlayer);
        const playerSlots = document.querySelectorAll('.player-slot');
        if (playerSlots[playerIndex]) {
            const slot = playerSlots[playerIndex];
            slot.classList.add('winner');
            const playerCards = slot.querySelectorAll('.player-cards .card');
            playerCards.forEach(cardEl => cardEl.classList.add('winning-card'));
        }
    }

    clearWinningHighlights() {
        this._currentWinnerData = null;
        // Clear community card highlights
        const container = this.elements.communityCards;
        if (container) {
            container.querySelectorAll('.winning-card').forEach(el => {
                el.classList.remove('winning-card');
            });
        }
        // Clear player-slot winner highlights
        document.querySelectorAll('.player-slot.winner').forEach(slot => {
            slot.classList.remove('winner');
            slot.querySelectorAll('.winning-card').forEach(el => {
                el.classList.remove('winning-card');
            });
        });
        // Hide winner highlight overlay
        if (this.elements.winnerHighlight) {
            this.elements.winnerHighlight.classList.remove('show', 'animate-winner');
        }
    }

    addWinnerChatLog(winnerData) {
        const chatMessages = this.elements.chatMessages;
        if (!chatMessages) return;

        const msg = document.createElement('div');
        msg.className = 'chat-message winner-chat-msg animate-fade-in';
        msg.innerHTML = `
            <div class="winner-chat-content">
                <span class="winner-chat-name">🎉 ${winnerData.player.name}</span>
                <span class="winner-chat-hand">${winnerData.description || ''}</span>
                <span class="winner-chat-amount">+${Helpers.formatChips(this.engine.getPotAmount())}</span>
            </div>
        `;
        chatMessages.appendChild(msg);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Notify if chat panel is collapsed
        const chatPanel = this.elements.chatPanel;
        if (chatPanel && chatPanel.classList.contains('collapsed')) {
            chatPanel.classList.add('has-new-message');
            const chatBtn = document.getElementById('btn-chat');
            if (chatBtn) chatBtn.classList.add('has-new-message');
        }
    }

    highlightCurrentPlayer(player) {
        this.playerPanel.highlightPlayer(player);
    }

    animateCardDeal(cards, targetElement) {
        this.cardRenderer.animateDeal(cards, targetElement);
    }

    animateChips(amount, fromElement, toElement) {
        this.tableRenderer.animateChips(amount, fromElement, toElement);
    }

    destroy() {
        this._timeouts.forEach(id => clearTimeout(id));
        this._timeouts = [];

        this._eventHandlers.forEach(({ event, handler }) => {
            this.engine.events.off(event, handler);
        });
        this._eventHandlers = [];

        if (this.tableRenderer && this.tableRenderer.destroy) {
            this.tableRenderer.destroy();
        }
        if (this.playerPanel && this.playerPanel.destroy) {
            this.playerPanel.destroy();
        }
        if (this.messageDisplay && this.messageDisplay.destroy) {
            this.messageDisplay.destroy();
        }

        this.elements = {};
        this.buttons = {};
        this.isInitialized = false;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = UIManager;
}

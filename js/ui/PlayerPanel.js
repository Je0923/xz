class PlayerPanel {
    constructor(uiManager) {
        this.ui = uiManager;
        this.playerSlots = [];
        this._timeouts = [];
    }

    initialize() {
        this.cachePlayerSlots();
    }

    cachePlayerSlots() {
        this.playerSlots = Array.from(document.querySelectorAll('.player-slot'));
    }

    render(players) {
        players.forEach((player, index) => {
            const slot = this.playerSlots[index];
            if (slot) {
                this.renderPlayer(slot, player);
            }
        });
    }

    renderPlayer(slot, player) {
        const cardsHTML = this.renderCards(player);
        const infoHTML = this.renderInfo(player);
        const betHTML = this.renderBet(player);
        const dealerHTML = player.isDealer ? '<div class="dealer-button">D</div>' : '';
        // All-in: triangle indicator next to avatar
        const allinIndicator = player.isAllIn ? '<div class="allin-indicator">◀ ALL-IN</div>' : '';

        // Check if this player just folded (had cards before, now folded)
        const hadCardsBefore = slot.querySelector('.player-cards .card') !== null;
        const justFolded = player.isFolded && hadCardsBefore;

        if (justFolded) {
            const existingCards = slot.querySelectorAll('.player-cards .card');
            const tableCenter = document.querySelector('.table-center');
            if (tableCenter && existingCards.length > 0) {
                const tableRect = tableCenter.getBoundingClientRect();
                const slotRect = slot.getBoundingClientRect();
                const offsetX = tableRect.left + tableRect.width / 2 - slotRect.left - slotRect.width / 2;
                const offsetY = tableRect.top + tableRect.height / 2 - slotRect.top - slotRect.height / 2;
                existingCards.forEach(card => {
                    card.style.setProperty('--fold-offset-x', offsetX + 'px');
                    card.style.setProperty('--fold-offset-y', offsetY + 'px');
                    card.classList.add('animate-fold-to-center');
                });
                setTimeout(() => {
                    this._applySlotContent(slot, player, cardsHTML, infoHTML, betHTML, dealerHTML, allinIndicator);
                }, 400);
                return;
            }
        }

        // Detect new deal via hand number tracking on the slot
        const currentHandNumber = this.ui.engine.roundManager ? this.ui.engine.roundManager.handNumber : 0;
        const lastHandNumber = parseInt(slot.dataset.handNumber || '0');
        const isNewDeal = player.hasCards && currentHandNumber > lastHandNumber;

        this._applySlotContent(slot, player, cardsHTML, infoHTML, betHTML, dealerHTML, allinIndicator);

        // Deal-from-center animation at start of each new hand
        if (isNewDeal) {
            slot.dataset.handNumber = String(currentHandNumber);
            const tableCenter = document.querySelector('.table-center');
            const newCards = slot.querySelectorAll('.player-cards .card');
            if (tableCenter && newCards.length > 0) {
                const tableRect = tableCenter.getBoundingClientRect();
                const slotRect = slot.getBoundingClientRect();
                const offsetX = tableRect.left + tableRect.width / 2 - slotRect.left - slotRect.width / 2;
                const offsetY = tableRect.top + tableRect.height / 2 - slotRect.top - slotRect.height / 2;
                newCards.forEach((card, i) => {
                    card.style.setProperty('--deal-offset-x', offsetX + 'px');
                    card.style.setProperty('--deal-offset-y', offsetY + 'px');
                    card.style.animationDelay = `${i * 100}ms`;
                    card.classList.add('animate-deal-from-center');
                });
            }
        }

        // All-in glow (box-shadow only, no transform to avoid layout shift)
        if (player.isAllIn) {
            const wasAllIn = slot.dataset.wasAllIn === 'true';
            if (!wasAllIn) {
                slot.classList.add('animate-allin-glow');
                setTimeout(() => slot.classList.remove('animate-allin-glow'), 1200);
            }
            slot.dataset.wasAllIn = 'true';
        } else {
            slot.dataset.wasAllIn = 'false';
        }
    }

    _applySlotContent(slot, player, cardsHTML, infoHTML, betHTML, dealerHTML, allinIndicator) {
        slot.innerHTML = `
            ${cardsHTML}
            ${infoHTML}
            ${betHTML}
            ${dealerHTML}
            ${allinIndicator}
        `;

        slot.classList.remove('active', 'folded', 'all-in', 'sitting-out');

        if (player.isSittingOut) {
            slot.classList.add('sitting-out');
        } else if (player.isFolded) {
            slot.classList.add('folded');
        } else if (player.isAllIn) {
            slot.classList.add('all-in');
        }

        const currentPlayer = this.ui.engine.getCurrentPlayer();
        if (currentPlayer && currentPlayer.id === player.id) {
            slot.classList.add('active');
        }
    }

    renderCards(player) {
        if (!player.hasCards) {
            return '<div class="player-cards"></div>';
        }

        const isHuman = player === this.ui.engine.humanPlayer;

        const cardsHTML = player.hand.cards.map(card => {
            const showCard = isHuman || card.faceUp;
            return this.ui.cardRenderer.renderCard(card, showCard);
        }).join('');

        return `<div class="player-cards">${cardsHTML}</div>`;
    }

    renderInfo(player) {
        const bustedBadge = (player.isSittingOut && player.chips <= 0)
            ? `<div class="player-busted">${I18n.t('msg.busted')}</div>`
            : '';
        return `
            <div class="player-info">
                <div class="player-avatar">${player.avatar}</div>
                <div class="player-name">${player.name}</div>
                <div class="player-chips">${Helpers.formatChips(player.chips)}</div>
                ${bustedBadge}
            </div>
        `;
    }

    renderBet(player) {
        if (player.currentBet <= 0) {
            return '';
        }
        return `<div class="player-bet">${Helpers.formatChips(player.currentBet)}</div>`;
    }

    highlightPlayer(player) {
        this.playerSlots.forEach((slot, index) => {
            const players = this.ui.engine.players;
            if (players[index] && players[index].id === player.id) {
                slot.classList.add('active');
            } else {
                slot.classList.remove('active');
            }
        });
    }

    showAction(player, action) {
        const playerIndex = this.ui.engine.players.findIndex(p => p.id === player.id);
        const slot = this.playerSlots[playerIndex];

        if (!slot) return;

        const actionBadge = document.createElement('div');
        actionBadge.className = 'action-badge animate-bounce-in';
        actionBadge.textContent = this.getActionLabel(action);
        slot.appendChild(actionBadge);

        const timeoutId = setTimeout(() => {
            actionBadge.remove();
        }, 2000);
        this._timeouts.push(timeoutId);
    }

    getActionLabel(action) {
        const labels = {
            'fold': 'FOLD',
            'check': 'CHECK',
            'call': 'CALL',
            'raise': 'RAISE',
            'all_in': 'ALL IN'
        };
        return labels[action] || action.toUpperCase();
    }

    destroy() {
        this._timeouts.forEach(id => clearTimeout(id));
        this._timeouts = [];
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = PlayerPanel;
}

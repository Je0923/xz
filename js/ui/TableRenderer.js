class TableRenderer {
    constructor(uiManager) {
        this.ui = uiManager;
        this.tableElement = null;
        this.playerSlots = [];
        this._timeouts = [];
    }

    initialize() {
        this.tableElement = document.querySelector('.poker-table');
        this.createPlayerSlots();
    }

    createPlayerSlots() {
        if (!this.tableElement) return;

        this.playerSlots = Array.from(this.tableElement.querySelectorAll('.player-slot'));

        if (this.playerSlots.length === 0) {
            const positions = [
                { class: 'bottom-center', angle: 270 },
                { class: 'left', angle: 180 },
                { class: 'top-left', angle: 135 },
                { class: 'top-center', angle: 90 },
                { class: 'top-right', angle: 45 },
                { class: 'right', angle: 0 }
            ];

            positions.forEach((pos, index) => {
                const slot = document.createElement('div');
                slot.className = `player-slot ${pos.class}`;
                slot.dataset.position = index;
                this.tableElement.appendChild(slot);
                this.playerSlots.push(slot);
            });
        }
    }

    renderPlayers(players) {
        players.forEach((player, index) => {
            const slot = this.playerSlots[index];
            if (!slot) return;

            this.renderPlayerSlot(slot, player);
        });
    }

    renderPlayerSlot(slot, player) {
        slot.innerHTML = '';
        slot.className = 'player-slot';

        if (player.isFolded) {
            slot.classList.add('folded');
        }

        const currentPlayer = this.ui.engine.getCurrentPlayer();
        if (currentPlayer && currentPlayer.id === player.id) {
            slot.classList.add('active');
        }

        const cardsHTML = this.renderPlayerCards(player);
        const infoHTML = this.renderPlayerInfo(player);

        slot.innerHTML = cardsHTML + infoHTML;

        if (player.currentBet > 0) {
            this.renderPlayerBet(slot, player);
        }

        if (player.isDealer) {
            this.renderDealerButton(slot);
        }
    }

    renderPlayerCards(player) {
        if (!player.hasCards) return '';

        const cardsHTML = player.hand.cards.map(card => {
            const showCard = card.faceUp || player === this.ui.engine.humanPlayer;
            return this.ui.cardRenderer.renderCard(card, showCard);
        }).join('');

        return `<div class="player-cards">${cardsHTML}</div>`;
    }

    renderPlayerInfo(player) {
        return `
            <div class="player-info">
                <div class="player-avatar">${player.avatar}</div>
                <div class="player-name">${player.name}</div>
                <div class="player-chips">${Helpers.formatChips(player.chips)}</div>
            </div>
        `;
    }

    renderPlayerBet(slot, player) {
        const betElement = document.createElement('div');
        betElement.className = 'player-bet';
        betElement.textContent = Helpers.formatChips(player.currentBet);
        slot.appendChild(betElement);
    }

    renderDealerButton(slot) {
        const button = document.createElement('div');
        button.className = 'dealer-button';
        button.textContent = 'D';
        slot.appendChild(button);
    }

    animateChips(amount, fromElement, toElement) {
        const chip = document.createElement('div');
        chip.className = 'chip animate-chips';
        chip.textContent = Helpers.formatChips(amount);

        if (fromElement) {
            const rect = fromElement.getBoundingClientRect();
            chip.style.left = rect.left + 'px';
            chip.style.top = rect.top + 'px';
        }

        document.body.appendChild(chip);

        const timeoutId = setTimeout(() => {
            chip.remove();
        }, 500);
        this._timeouts.push(timeoutId);
    }

    highlightWinner(playerIndex) {
        const slot = this.playerSlots[playerIndex];
        if (slot) {
            slot.classList.add('winner');
            const timeoutId = setTimeout(() => {
                slot.classList.remove('winner');
            }, Constants.TIMEOUTS.WINNER_DISPLAY);
            this._timeouts.push(timeoutId);
        }
    }

    clearHighlights() {
        this.playerSlots.forEach(slot => {
            slot.classList.remove('active', 'winner', 'folded');
        });
    }

    destroy() {
        this._timeouts.forEach(id => clearTimeout(id));
        this._timeouts = [];
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TableRenderer;
}

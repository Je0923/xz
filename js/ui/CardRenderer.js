class CardRenderer {
    constructor(uiManager) {
        this.ui = uiManager;
        this.communityCardsContainer = null;
        this.playerHandContainer = null;
    }

    initialize() {
        this.communityCardsContainer = document.querySelector('.community-cards');
        this.playerHandContainer = document.querySelector('.player-hand');
    }

    renderCard(card, faceUp = true) {
        if (faceUp) {
            const colorClass = card.isRed ? 'red' : 'black';
            return `
                <div class="card ${colorClass}">
                    <span class="corner corner-top"><span class="corner-rank">${card.rank}</span><span class="corner-suit">${card.symbol}</span></span>
                    <span class="rank">${card.rank}</span>
                    <span class="suit">${card.symbol}</span>
                    <span class="corner corner-bottom"><span class="corner-rank">${card.rank}</span><span class="corner-suit">${card.symbol}</span></span>
                </div>
            `;
        } else {
            return '<div class="card card-back"></div>';
        }
    }

    renderCommunityCards(cards) {
        if (!this.communityCardsContainer) return;

        this.communityCardsContainer.innerHTML = '';

        cards.forEach((card, index) => {
            const cardElement = document.createElement('div');
            cardElement.innerHTML = this.renderCard(card, true);
            const cardNode = cardElement.firstElementChild;
            cardNode.style.animationDelay = `${index * 100}ms`;
            this.communityCardsContainer.appendChild(cardNode);
        });
    }

    renderPlayerHand(cards) {
        if (!this.playerHandContainer) return;

        // Skip re-render if cards haven't changed
        const newKey = cards.map(c => c.id).join(',');
        if (this._lastPlayerHandKey === newKey) return;
        this._lastPlayerHandKey = newKey;

        this.playerHandContainer.innerHTML = '';

        cards.forEach((card, index) => {
            const cardElement = document.createElement('div');
            cardElement.innerHTML = this.renderCard(card, true);
            const cardNode = cardElement.firstElementChild;
            cardNode.classList.add('animate-deal');
            cardNode.style.animationDelay = `${index * 150}ms`;
            this.playerHandContainer.appendChild(cardNode);
        });
    }

    dealCommunityCards(cards, phase) {
        if (!this.communityCardsContainer) return;

        cards.forEach((card, index) => {
            setTimeout(() => {
                const cardElement = document.createElement('div');
                cardElement.innerHTML = this.renderCard(card, true);
                const cardNode = cardElement.firstElementChild;
                cardNode.classList.add('animate-deal');
                this.communityCardsContainer.appendChild(cardNode);
            }, index * GameConfig.CARD_DEAL_DELAY);
        });
    }

    flipCard(cardElement, card) {
        cardElement.classList.add('animate-flip');

        setTimeout(() => {
            cardElement.outerHTML = this.renderCard(card, true);
        }, 150);
    }

    animateDeal(cards, targetElement) {
        if (!targetElement) return;

        cards.forEach((card, index) => {
            setTimeout(() => {
                const cardElement = document.createElement('div');
                cardElement.innerHTML = this.renderCard(card);
                const cardNode = cardElement.firstElementChild;
                cardNode.classList.add('animate-deal');
                targetElement.appendChild(cardNode);
            }, index * GameConfig.CARD_DEAL_DELAY);
        });
    }

    createCardElement(card, faceUp = true) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = this.renderCard(card, faceUp);
        return wrapper.firstElementChild;
    }

    showCard(cardElement) {
        cardElement.classList.remove('card-back');
    }

    hideCard(cardElement) {
        cardElement.classList.add('card-back');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CardRenderer;
}

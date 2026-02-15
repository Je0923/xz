class Deck {
    constructor() {
        this.cards = [];
        this.dealtCards = [];
        this.reset();
    }
    
    reset() {
        this.cards = Card.createDeck();
        this.dealtCards = [];
        return this;
    }
    
    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
        return this;
    }
    
    deal(count = 1) {
        const dealt = [];
        for (let i = 0; i < count && this.cards.length > 0; i++) {
            const card = this.cards.pop();
            this.dealtCards.push(card);
            dealt.push(card);
        }
        return dealt;
    }
    
    dealOne() {
        if (this.cards.length === 0) {
            return null;
        }
        const card = this.cards.pop();
        this.dealtCards.push(card);
        return card;
    }
    
    dealFaceUp(count = 1) {
        const cards = this.deal(count);
        cards.forEach(card => card.show());
        return cards;
    }
    
    dealFaceDown(count = 1) {
        const cards = this.deal(count);
        cards.forEach(card => card.hide());
        return cards;
    }
    
    get remaining() {
        return this.cards.length;
    }
    
    get isEmpty() {
        return this.cards.length === 0;
    }
    
    get totalDealt() {
        return this.dealtCards.length;
    }
    
    burn() {
        if (this.cards.length > 0) {
            const burned = this.cards.pop();
            this.dealtCards.push(burned);
            return burned;
        }
        return null;
    }
    
    peek(index = 0) {
        if (index < 0 || index >= this.cards.length) {
            return null;
        }
        return this.cards[this.cards.length - 1 - index];
    }
    
    toArray() {
        return [...this.cards];
    }
    
    toJSON() {
        return {
            cards: this.cards.map(c => c.toJSON()),
            dealtCards: this.dealtCards.map(c => c.toJSON())
        };
    }
    
    static fromJSON(json) {
        const deck = new Deck();
        deck.cards = json.cards.map(c => Card.fromJSON(c));
        deck.dealtCards = json.dealtCards.map(c => Card.fromJSON(c));
        return deck;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Deck;
}

class Card {
    constructor(suit, rank) {
        this.suit = suit;
        this.rank = rank;
        this.faceUp = false;
        this.id = `${rank}_${suit}`;
    }
    
    get value() {
        return GameConfig.RANK_VALUES[this.rank];
    }
    
    get symbol() {
        return GameConfig.SUIT_SYMBOLS[this.suit];
    }
    
    get color() {
        return GameConfig.SUIT_COLORS[this.suit];
    }
    
    get isRed() {
        return this.suit === 'hearts' || this.suit === 'diamonds';
    }
    
    get displayName() {
        return `${this.rank}${this.symbol}`;
    }
    
    flip() {
        this.faceUp = !this.faceUp;
        return this;
    }
    
    show() {
        this.faceUp = true;
        return this;
    }
    
    hide() {
        this.faceUp = false;
        return this;
    }
    
    compareTo(other) {
        if (this.value !== other.value) {
            return this.value - other.value;
        }
        const suitOrder = { spades: 4, hearts: 3, diamonds: 2, clubs: 1 };
        return suitOrder[this.suit] - suitOrder[other.suit];
    }
    
    equals(other) {
        return this.suit === other.suit && this.rank === other.rank;
    }
    
    clone() {
        const card = new Card(this.suit, this.rank);
        card.faceUp = this.faceUp;
        return card;
    }
    
    toJSON() {
        return {
            suit: this.suit,
            rank: this.rank,
            faceUp: this.faceUp,
            id: this.id
        };
    }
    
    static fromJSON(json) {
        const card = new Card(json.suit, json.rank);
        card.faceUp = json.faceUp;
        return card;
    }
    
    static createDeck() {
        const deck = [];
        for (const suit of GameConfig.SUITS) {
            for (const rank of GameConfig.RANKS) {
                deck.push(new Card(suit, rank));
            }
        }
        return deck;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Card;
}

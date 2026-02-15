class Hand {
    constructor(cards = []) {
        this.cards = cards;
    }
    
    addCard(card) {
        this.cards.push(card);
        return this;
    }
    
    addCards(cards) {
        this.cards.push(...cards);
        return this;
    }
    
    removeCard(card) {
        const index = this.cards.findIndex(c => c.equals(card));
        if (index !== -1) {
            return this.cards.splice(index, 1)[0];
        }
        return null;
    }
    
    clear() {
        this.cards = [];
        return this;
    }
    
    get size() {
        return this.cards.length;
    }
    
    get isEmpty() {
        return this.cards.length === 0;
    }
    
    sortByValue(ascending = false) {
        this.cards.sort((a, b) => {
            const diff = a.value - b.value;
            return ascending ? diff : -diff;
        });
        return this;
    }
    
    sortBySuit() {
        const suitOrder = { spades: 4, hearts: 3, diamonds: 2, clubs: 1 };
        this.cards.sort((a, b) => {
            if (suitOrder[a.suit] !== suitOrder[b.suit]) {
                return suitOrder[b.suit] - suitOrder[a.suit];
            }
            return b.value - a.value;
        });
        return this;
    }
    
    getCardsBySuit(suit) {
        return this.cards.filter(c => c.suit === suit);
    }
    
    getCardsByRank(rank) {
        return this.cards.filter(c => c.rank === rank);
    }
    
    getCardsByValue(value) {
        return this.cards.filter(c => c.value === value);
    }
    
    getUniqueValues() {
        return [...new Set(this.cards.map(c => c.value))].sort((a, b) => b - a);
    }
    
    getUniqueSuits() {
        return [...new Set(this.cards.map(c => c.suit))];
    }
    
    getValueCounts() {
        const counts = {};
        for (const card of this.cards) {
            counts[card.value] = (counts[card.value] || 0) + 1;
        }
        return counts;
    }
    
    getSuitCounts() {
        const counts = {};
        for (const card of this.cards) {
            counts[card.suit] = (counts[card.suit] || 0) + 1;
        }
        return counts;
    }
    
    hasRank(rank) {
        return this.cards.some(c => c.rank === rank);
    }
    
    hasSuit(suit) {
        return this.cards.some(c => c.suit === suit);
    }
    
    hasValue(value) {
        return this.cards.some(c => c.value === value);
    }
    
    get highestCard() {
        if (this.cards.length === 0) return null;
        return this.cards.reduce((highest, card) => 
            card.value > highest.value ? card : highest
        );
    }
    
    get lowestCard() {
        if (this.cards.length === 0) return null;
        return this.cards.reduce((lowest, card) => 
            card.value < lowest.value ? card : lowest
        );
    }
    
    clone() {
        return new Hand(this.cards.map(c => c.clone()));
    }
    
    toArray() {
        return [...this.cards];
    }
    
    toJSON() {
        return this.cards.map(c => c.toJSON());
    }
    
    static fromJSON(json) {
        return new Hand(json.map(c => Card.fromJSON(c)));
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Hand;
}

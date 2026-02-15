const Helpers = {
    formatChips(amount) {
        if (amount >= 1000000) {
            return (amount / 1000000).toFixed(1) + 'M';
        } else if (amount >= 1000) {
            return (amount / 1000).toFixed(1) + 'K';
        }
        return amount.toLocaleString();
    },
    
    formatNumber(num) {
        return num.toLocaleString();
    },
    
    shuffle(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    },
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
    
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },
    
    clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    },
    
    deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    },
    
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    getCardDisplayName(rank, suit) {
        const suitSymbols = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' };
        return `${rank}${suitSymbols[suit] || suit}`;
    },
    
    isValidCard(rank, suit) {
        const validRanks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        const validSuits = ['hearts', 'diamonds', 'clubs', 'spades'];
        return validRanks.includes(rank) && validSuits.includes(suit);
    },
    
    calculatePotOdds(callAmount, potSize) {
        if (callAmount === 0) return 0;
        return (callAmount / (potSize + callAmount)) * 100;
    },
    
    getHandStrengthPercentage(handRank, kickers) {
        const basePercentage = handRank * 10;
        const kickerBonus = kickers.reduce((sum, k, i) => sum + k * Math.pow(0.1, i + 1), 0);
        return Math.min(basePercentage + kickerBonus, 100);
    },
    
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },
    
    EventEmitter: class {
        constructor() {
            this.events = {};
        }
        
        on(event, callback) {
            if (!this.events[event]) {
                this.events[event] = [];
            }
            this.events[event].push(callback);
            return () => this.off(event, callback);
        }
        
        off(event, callback) {
            if (!this.events[event]) return;
            this.events[event] = this.events[event].filter(cb => cb !== callback);
        }
        
        emit(event, data) {
            if (!this.events[event]) return;
            this.events[event].forEach(callback => callback(data));
        }
        
        once(event, callback) {
            const unsubscribe = this.on(event, (data) => {
                callback(data);
                unsubscribe();
            });
        }
        
        removeAllListeners(event) {
            if (event) {
                delete this.events[event];
            } else {
                this.events = {};
            }
        }
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Helpers;
}

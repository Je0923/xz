class AIStrategy {
    constructor(difficulty = 'medium') {
        this.difficulty = difficulty;
        this.personality = this.generatePersonality();
    }
    
    generatePersonality() {
        return {
            aggressiveness: Math.random() * 0.3 + 0.3,
            bluffFrequency: Math.random() * 0.15 + 0.05,
            tightness: Math.random() * 0.3 + 0.3,
            callFrequency: Math.random() * 0.2 + 0.3
        };
    }
    
    getDifficultyParams() {
        const params = {
            easy: {
                handStrengthWeight: 0.6,
                positionWeight: 0.3,
                potOddsWeight: 0.4,
                randomFactor: 0.3,
                bluffFrequency: 0.05,
                foldThreshold: 0.4,
                raiseThreshold: 0.75
            },
            medium: {
                handStrengthWeight: 0.75,
                positionWeight: 0.5,
                potOddsWeight: 0.6,
                randomFactor: 0.15,
                bluffFrequency: 0.12,
                foldThreshold: 0.35,
                raiseThreshold: 0.65
            },
            hard: {
                handStrengthWeight: 0.9,
                positionWeight: 0.7,
                potOddsWeight: 0.8,
                randomFactor: 0.05,
                bluffFrequency: 0.2,
                foldThreshold: 0.25,
                raiseThreshold: 0.55
            }
        };
        
        return params[this.difficulty] || params.medium;
    }
    
    makeDecision(player, gameContext) {
        const {
            communityCards,
            potSize,
            currentBet,
            minRaise,
            maxRaise,
            position,
            playersInHand,
            bettingHistory
        } = gameContext;
        
        const params = this.getDifficultyParams();
        const handStrength = this.evaluateHandStrength(player, communityCards);
        const positionBonus = this.getPositionBonus(position);
        const potOddsValue = this.calculatePotOddsValue(currentBet, potSize);
        
        let decisionScore = handStrength * params.handStrengthWeight;
        decisionScore += positionBonus * params.positionWeight;
        decisionScore += potOddsValue * params.potOddsWeight;
        decisionScore += (Math.random() - 0.5) * params.randomFactor;
        
        decisionScore = Helpers.clamp(decisionScore, 0, 1);
        
        const shouldBluff = Math.random() < params.bluffFrequency * this.personality.bluffFrequency * 3;
        
        if (shouldBluff && decisionScore < 0.5) {
            decisionScore = 0.5 + Math.random() * 0.3;
        }
        
        return this.selectAction(decisionScore, params, {
            currentBet,
            minRaise,
            maxRaise,
            playerChips: player.chips,
            potSize
        });
    }
    
    evaluateHandStrength(player, communityCards) {
        const allCards = [...player.hand.cards, ...communityCards];
        
        if (allCards.length < 2) {
            return this.evaluateStartingHand(player.hand.cards);
        }
        
        if (allCards.length >= 5) {
            try {
                const hand = HandEvaluator.evaluate(allCards);
                return HandEvaluator.getHandStrength(hand) / 100;
            } catch (e) {
                return 0.3;
            }
        }
        
        return this.evaluateStartingHand(player.hand.cards);
    }
    
    evaluateStartingHand(cards) {
        if (cards.length < 2) return 0.3;
        
        const [card1, card2] = cards;
        const v1 = card1.value;
        const v2 = card2.value;
        const suited = card1.suit === card2.suit;
        const connected = Math.abs(v1 - v2) === 1;
        const gap = Math.abs(v1 - v2);
        
        let strength = 0;
        
        if (v1 === v2) {
            strength = 0.5 + (v1 / 14) * 0.4;
        } else {
            const highCard = Math.max(v1, v2);
            const lowCard = Math.min(v1, v2);
            
            strength = (highCard + lowCard) / 28 * 0.5;
            
            if (suited) strength += 0.1;
            if (connected) strength += 0.05;
            if (gap <= 2) strength += 0.03;
            
            if (highCard === 14) strength += 0.15;
            if (highCard >= 13) strength += 0.05;
        }
        
        return Helpers.clamp(strength, 0, 1);
    }
    
    getPositionBonus(position) {
        const bonuses = {
            'late': 0.15,
            'middle': 0.05,
            'early': -0.05,
            'heads-up': 0.1,
            'sb': -0.05,
            'bb': 0
        };
        
        return bonuses[position] || 0;
    }
    
    calculatePotOddsValue(callAmount, potSize) {
        if (callAmount === 0) return 0.5;
        
        const potOdds = callAmount / (potSize + callAmount);
        
        if (potOdds < 0.2) return 0.3;
        if (potOdds < 0.33) return 0.2;
        if (potOdds < 0.5) return 0;
        return -0.2;
    }
    
    selectAction(score, params, context) {
        const { currentBet, minRaise, maxRaise, playerChips, potSize, playerCurrentBet } = context;
        const callAmount = Math.max(0, currentBet - (playerCurrentBet || 0));
        
        if (score < params.foldThreshold && callAmount > 0) {
            if (callAmount > playerChips * 0.3) {
                return { action: GameConfig.ACTIONS.FOLD, amount: 0 };
            }
        }
        
        if (score > params.raiseThreshold && minRaise <= maxRaise) {
            const raiseAmount = this.calculateRaiseAmount(score, context);
            if (raiseAmount >= minRaise && raiseAmount <= maxRaise) {
                return { action: GameConfig.ACTIONS.RAISE, amount: raiseAmount };
            }
        }
        
        if (callAmount === 0) {
            return { action: GameConfig.ACTIONS.CHECK, amount: 0 };
        }
        
        if (callAmount <= playerChips) {
            const callDecision = score + (Math.random() * 0.2 - 0.1);
            if (callDecision > params.foldThreshold || callAmount <= potSize * 0.1) {
                return { action: GameConfig.ACTIONS.CALL, amount: callAmount };
            }
        }
        
        return { action: GameConfig.ACTIONS.FOLD, amount: 0 };
    }
    
    calculateRaiseAmount(score, context) {
        const { minRaise, maxRaise, playerChips, potSize } = context;
        
        let baseRaise = potSize * (0.5 + score * 0.5);
        
        baseRaise = Math.max(minRaise, Math.min(baseRaise, maxRaise));
        
        if (score > 0.9 && playerChips < baseRaise * 1.5) {
            return playerChips;
        }
        
        return Math.floor(baseRaise);
    }
    
    getStartingHandRange() {
        const ranges = {
            easy: {
                premium: ['AA', 'KK', 'QQ', 'JJ', 'AKs'],
                strong: ['TT', '99', 'AKo', 'AQs', 'AJs', 'KQs'],
                playable: ['88', '77', 'AQo', 'ATs', 'KJs', 'QJs', 'JTs']
            },
            medium: {
                premium: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
                strong: ['TT', '99', '88', 'AQs', 'AJs', 'ATs', 'KQs', 'KJs'],
                playable: ['77', '66', '55', 'AQo', 'AJo', 'ATo', 'KQo', 'QJs', 'JTs', 'T9s']
            },
            hard: {
                premium: ['AA', 'KK', 'QQ', 'JJ', 'TT', 'AKs', 'AKo', 'AQs'],
                strong: ['99', '88', '77', 'AQo', 'AJs', 'ATs', 'A9s', 'KQs', 'KJs', 'KTs', 'QJs'],
                playable: ['66', '55', '44', '33', '22', 'AJo', 'ATo', 'A9o', 'A8s', 'A7s', 'KQo', 'KJo', 'QJo', 'JTs', 'T9s', '98s']
            }
        };
        
        return ranges[this.difficulty] || ranges.medium;
    }
    
    shouldPlayStartingHand(cards) {
        const handNotation = this.cardsToNotation(cards);
        const range = this.getStartingHandRange();
        
        if (range.premium.includes(handNotation)) return true;
        if (range.strong.includes(handNotation)) return Math.random() > 0.2;
        if (range.playable.includes(handNotation)) return Math.random() > 0.5;
        
        return false;
    }
    
    cardsToNotation(cards) {
        if (cards.length < 2) return '';
        
        const [c1, c2] = cards;
        const ranks = c1.value >= c2.value 
            ? c1.rank + c2.rank 
            : c2.rank + c1.rank;
        
        if (c1.rank === c2.rank) {
            return ranks;
        }
        
        const suited = c1.suit === c2.suit ? 's' : 'o';
        return ranks + suited;
    }
    
    adjustForTableDynamics(gameContext) {
        const { playersInHand, bettingHistory, aggressors } = gameContext;
        
        let adjustment = 0;
        
        if (playersInHand <= 3) {
            adjustment += 0.1;
        }
        
        if (aggressors && aggressors.length > 1) {
            adjustment -= 0.1;
        }
        
        const recentRaises = bettingHistory?.filter(b => b.action === 'raise').length || 0;
        if (recentRaises > 1) {
            adjustment -= 0.15;
        }
        
        return adjustment;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIStrategy;
}

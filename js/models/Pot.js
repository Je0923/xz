class Pot {
    constructor() {
        this.mainPot = 0;
        this.sidePots = [];
        this.contributions = new Map();
        this.events = new Helpers.EventEmitter();
    }
    
    addContribution(player, amount) {
        const playerId = player.id;
        const currentContribution = this.contributions.get(playerId) || 0;
        this.contributions.set(playerId, currentContribution + amount);
        
        this.mainPot += amount;
        this.events.emit('potUpdated', { 
            totalPot: this.totalPot,
            contribution: { playerId, amount }
        });
        
        return this;
    }
    
    get totalPot() {
        return this.mainPot + this.sidePots.reduce((sum, pot) => sum + pot.amount, 0);
    }
    
    getContribution(playerId) {
        return this.contributions.get(playerId) || 0;
    }
    
    calculateSidePots(players) {
        const activePlayers = players.filter(p => p.isInHand && this.getContribution(p.id) > 0);
        
        if (activePlayers.length === 0) {
            return [];
        }
        
        const contributions = activePlayers.map(p => ({
            player: p,
            amount: this.getContribution(p.id)
        }));
        
        contributions.sort((a, b) => a.amount - b.amount);
        
        const allPots = [];
        let processedAmount = 0;
        
        while (contributions.length > 0) {
            const minContribution = contributions[0].amount;
            const potAmount = (minContribution - processedAmount) * contributions.length;
            
            if (potAmount > 0) {
                const eligiblePlayers = contributions.map(c => c.player);
                
                allPots.push({
                    amount: potAmount,
                    eligiblePlayers: eligiblePlayers,
                    isAllInPot: contributions.some(c => c.player.isAllIn)
                });
            }
            
            processedAmount = minContribution;
            
            while (contributions.length > 0 && contributions[0].amount === processedAmount) {
                contributions.shift();
            }
        }
        
        if (allPots.length === 0) {
            return [];
        }
        
        const lastPot = allPots[allPots.length - 1];
        this.mainPot = lastPot.amount;
        this.mainPotEligiblePlayers = lastPot.eligiblePlayers;
        
        this.sidePots = allPots.slice(0, -1);
        
        return this.sidePots;
    }
    
    distributeWinnings(winners, communityCards) {
        const distributions = [];
        
        if (this.sidePots.length === 0) {
            const shareAmount = Math.floor(this.mainPot / winners.length);
            const remainder = this.mainPot % winners.length;
            
            for (let i = 0; i < winners.length; i++) {
                const amount = shareAmount + (i < remainder ? 1 : 0);
                distributions.push({
                    player: winners[i].player,
                    amount: amount,
                    hand: winners[i].hand,
                    potType: 'main'
                });
            }
        } else {
            for (const sidePot of this.sidePots) {
                const eligibleWinners = winners.filter(w => 
                    sidePot.eligiblePlayers.some(p => p.id === w.player.id)
                );
                
                if (eligibleWinners.length > 0) {
                    const shareAmount = Math.floor(sidePot.amount / eligibleWinners.length);
                    const remainder = sidePot.amount % eligibleWinners.length;
                    
                    for (let i = 0; i < eligibleWinners.length; i++) {
                        const amount = shareAmount + (i < remainder ? 1 : 0);
                        distributions.push({
                            player: eligibleWinners[i].player,
                            amount: amount,
                            hand: eligibleWinners[i].hand,
                            potType: 'side'
                        });
                    }
                }
            }
            
            const mainPotWinners = this.mainPotEligiblePlayers 
                ? winners.filter(w => 
                    this.mainPotEligiblePlayers.some(p => p.id === w.player.id)
                )
                : winners.filter(w => this.contributions.has(w.player.id));
            
            if (mainPotWinners.length > 0) {
                const shareAmount = Math.floor(this.mainPot / mainPotWinners.length);
                const remainder = this.mainPot % mainPotWinners.length;
                
                for (let i = 0; i < mainPotWinners.length; i++) {
                    const amount = shareAmount + (i < remainder ? 1 : 0);
                    distributions.push({
                        player: mainPotWinners[i].player,
                        amount: amount,
                        hand: mainPotWinners[i].hand,
                        potType: 'main'
                    });
                }
            }
        }
        
        for (const distribution of distributions) {
            distribution.player.winChips(distribution.amount);
        }
        
        this.events.emit('winningsDistributed', { distributions });
        
        return distributions;
    }
    
    reset() {
        this.mainPot = 0;
        this.sidePots = [];
        this.contributions.clear();
        this.events.emit('potReset');
        return this;
    }
    
    toJSON() {
        return {
            mainPot: this.mainPot,
            mainPotEligiblePlayerIds: this.mainPotEligiblePlayers 
                ? this.mainPotEligiblePlayers.map(p => p.id) 
                : [],
            sidePots: this.sidePots.map(pot => ({
                amount: pot.amount,
                eligiblePlayerIds: pot.eligiblePlayers.map(p => p.id),
                isAllInPot: pot.isAllInPot
            })),
            contributions: Object.fromEntries(this.contributions)
        };
    }
    
    static fromJSON(json, players) {
        const pot = new Pot();
        pot.mainPot = json.mainPot;
        
        pot.mainPotEligiblePlayers = (json.mainPotEligiblePlayerIds || [])
            .map(id => players.find(p => p.id === id))
            .filter(Boolean);
        
        pot.sidePots = json.sidePots.map(sp => ({
            amount: sp.amount,
            eligiblePlayers: sp.eligiblePlayerIds.map(id => 
                players.find(p => p.id === id)
            ).filter(Boolean),
            isAllInPot: sp.isAllInPot
        }));
        
        pot.contributions = new Map(Object.entries(json.contributions).map(
            ([id, amount]) => [id, amount]
        ));
        
        return pot;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Pot;
}

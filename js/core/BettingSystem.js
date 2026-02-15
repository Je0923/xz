class BettingSystem {
    constructor() {
        this.currentBet = 0;
        this.minRaise = 0;
        this.lastRaiseAmount = 0;
        this.currentPlayerIndex = -1;
        this.lastAggressorIndex = -1;
        this.actorsThisRound = new Set();
        this.events = new Helpers.EventEmitter();
    }

    initialize(players, dealerIndex, smallBlind, bigBlind) {
        this.currentBet = bigBlind;
        this.minRaise = bigBlind;
        this.lastRaiseAmount = bigBlind;
        this.actorsThisRound.clear();
        this.lastAggressorIndex = -1;

        const sbIndex = this.getNextActiveIndex(players, dealerIndex);
        const bbIndex = this.getNextActiveIndex(players, sbIndex);

        const sbPlayer = players[sbIndex];
        const bbPlayer = players[bbIndex];

        if (sbPlayer && sbPlayer.chips > 0) {
            const sbAmount = sbPlayer.bet(Math.min(smallBlind, sbPlayer.chips));
            sbPlayer.isSmallBlind = true;
            this.events.emit('blindPosted', {
                player: sbPlayer,
                type: 'small',
                amount: sbAmount
            });
        }

        if (bbPlayer && bbPlayer.chips > 0) {
            const bbAmount = bbPlayer.bet(Math.min(bigBlind, bbPlayer.chips));
            bbPlayer.isBigBlind = true;
            this.events.emit('blindPosted', {
                player: bbPlayer,
                type: 'big',
                amount: bbAmount
            });
        }

        this.currentPlayerIndex = this.getNextActiveIndex(players, bbIndex);

        return {
            sbIndex,
            bbIndex,
            firstToActIndex: this.currentPlayerIndex
        };
    }

    startNewRound(players, dealerIndex) {
        this.currentBet = 0;
        this.minRaise = 0;
        this.lastRaiseAmount = 0;
        this.actorsThisRound.clear();
        this.lastAggressorIndex = -1;

        for (const player of players) {
            player.resetForNewRound();
        }

        this.currentPlayerIndex = this.getNextActiveIndex(players, dealerIndex);
        return this.currentPlayerIndex;
    }

    getNextActiveIndex(players, fromIndex) {
        if (players.length === 0) return -1;

        let index = (fromIndex + 1) % players.length;
        let count = 0;

        while (count < players.length) {
            const player = players[index];
            if (player && player.isInHand && !player.isAllIn && player.chips > 0) {
                return index;
            }
            index = (index + 1) % players.length;
            count++;
        }

        return -1;
    }

    getCurrentPlayer(players) {
        if (this.currentPlayerIndex < 0 || this.currentPlayerIndex >= players.length) {
            return null;
        }
        return players[this.currentPlayerIndex];
    }

    canCheck(player) {
        return player.currentBet >= this.currentBet;
    }

    getCallAmount(player) {
        return Math.max(0, this.currentBet - player.currentBet);
    }

    getMinRaiseAmount(player) {
        // Return total amount to raise TO (including current bet)
        // Consistent with getMaxRaiseAmount and processAction logic
        return this.currentBet + this.minRaise;
    }

    getMaxRaiseAmount(player) {
        return player.chips + player.currentBet;
    }

    getValidActions(player) {
        const actions = [];
        const callAmount = this.getCallAmount(player);

        actions.push({
            type: GameConfig.ACTIONS.FOLD,
            amount: 0,
            label: 'Fold'
        });

        if (this.canCheck(player)) {
            actions.push({
                type: GameConfig.ACTIONS.CHECK,
                amount: 0,
                label: 'Check'
            });
        } else {
            actions.push({
                type: GameConfig.ACTIONS.CALL,
                amount: Math.min(callAmount, player.chips),
                label: `Call ${Helpers.formatChips(callAmount)}`
            });
        }

        if (player.chips > callAmount) {
            const minRaise = this.getMinRaiseAmount(player);
            const maxRaise = this.getMaxRaiseAmount(player);

            if (minRaise <= maxRaise) {
                actions.push({
                    type: GameConfig.ACTIONS.RAISE,
                    minAmount: minRaise,
                    maxAmount: maxRaise,
                    label: 'Raise'
                });
            }
        }

        if (player.chips > 0) {
            actions.push({
                type: GameConfig.ACTIONS.ALL_IN,
                amount: player.chips,
                label: `All-In ${Helpers.formatChips(player.chips)}`
            });
        }

        return actions;
    }

    processAction(players, player, action, amount = 0) {
        const playerIndex = players.indexOf(player);

        this.actorsThisRound.add(player.id);

        switch (action) {
            case GameConfig.ACTIONS.FOLD:
                player.fold();
                break;

            case GameConfig.ACTIONS.CHECK:
                player.check();
                break;

            case GameConfig.ACTIONS.CALL:
                const callAmount = this.getCallAmount(player);
                player.call(callAmount);
                break;

            case GameConfig.ACTIONS.RAISE:
                const raiseAmount = amount - player.currentBet;
                if (raiseAmount <= 0) {
                    // amount too small for raise, fallback to call
                    const fallbackCallAmt = Math.max(0, this.currentBet - player.currentBet);
                    if (fallbackCallAmt > 0) {
                        player.call(fallbackCallAmt);
                    } else {
                        player.check();
                    }
                    break;
                }
                player.raise(raiseAmount);

                this.lastRaiseAmount = amount - this.currentBet;
                this.minRaise = Math.max(this.lastRaiseAmount, this.minRaise);
                this.currentBet = amount;
                this.lastAggressorIndex = playerIndex;
                this.actorsThisRound.clear();
                this.actorsThisRound.add(player.id);
                break;

            case GameConfig.ACTIONS.ALL_IN:
                const allInAmount = player.allIn();

                if (player.currentBet > this.currentBet) {
                    this.lastRaiseAmount = player.currentBet - this.currentBet;
                    this.minRaise = Math.max(this.lastRaiseAmount, this.minRaise);
                    this.currentBet = player.currentBet;
                    this.lastAggressorIndex = playerIndex;
                    this.actorsThisRound.clear();
                    this.actorsThisRound.add(player.id);
                }
                break;
        }

        this.events.emit('actionProcessed', {
            player,
            action,
            amount: player.currentBet,
            currentBet: this.currentBet
        });

        return this.moveToNextPlayer(players, playerIndex);
    }

    moveToNextPlayer(players, currentIndex) {
        const startIndex = currentIndex;
        let nextIndex = (currentIndex + 1) % players.length;
        let count = 0;

        while (count < players.length) {
            const nextPlayer = players[nextIndex];

            if (nextPlayer && nextPlayer.isInHand && !nextPlayer.isAllIn && nextPlayer.chips > 0) {
                if (!this.actorsThisRound.has(nextPlayer.id)) {
                    this.currentPlayerIndex = nextIndex;
                    return nextIndex;
                }
            }

            nextIndex = (nextIndex + 1) % players.length;
            count++;
        }

        this.currentPlayerIndex = -1;
        return -1;
    }

    isRoundComplete(players) {
        const activePlayers = players.filter(p => p.isInHand && !p.isAllIn && p.chips > 0);

        if (activePlayers.length <= 1) {
            return true;
        }

        for (const player of activePlayers) {
            if (!this.actorsThisRound.has(player.id)) {
                return false;
            }

            if (player.currentBet < this.currentBet) {
                return false;
            }
        }

        return true;
    }

    getActivePlayers(players) {
        return players.filter(p => p.isInHand);
    }

    getPlayersInHand(players) {
        return players.filter(p => p.isInHand && !p.isFolded);
    }

    reset() {
        this.currentBet = 0;
        this.minRaise = 0;
        this.lastRaiseAmount = 0;
        this.currentPlayerIndex = -1;
        this.lastAggressorIndex = -1;
        this.actorsThisRound.clear();
        return this;
    }

    toJSON() {
        return {
            currentBet: this.currentBet,
            minRaise: this.minRaise,
            lastRaiseAmount: this.lastRaiseAmount,
            currentPlayerIndex: this.currentPlayerIndex,
            lastAggressorIndex: this.lastAggressorIndex,
            actorsThisRound: Array.from(this.actorsThisRound)
        };
    }

    static fromJSON(json) {
        const system = new BettingSystem();
        system.currentBet = json.currentBet;
        system.minRaise = json.minRaise;
        system.lastRaiseAmount = json.lastRaiseAmount;
        system.currentPlayerIndex = json.currentPlayerIndex;
        system.lastAggressorIndex = json.lastAggressorIndex;
        system.actorsThisRound = new Set(json.actorsThisRound);
        return system;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = BettingSystem;
}

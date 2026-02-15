class RoundManager {
    constructor() {
        this.phase = GameConfig.GAME_PHASES.WAITING;
        this.communityCards = [];
        this.deck = null;
        this.pot = null;
        this.bettingSystem = null;
        this.dealerIndex = 0;
        this.handNumber = 0;
        this.events = new Helpers.EventEmitter();
    }

    isHandInProgress() {
        return this.phase !== GameConfig.GAME_PHASES.WAITING &&
            this.phase !== GameConfig.GAME_PHASES.HAND_COMPLETE;
    }

    startNewHand(players, smallBlind, bigBlind) {
        this.handNumber++;
        this.phase = GameConfig.GAME_PHASES.PRE_FLOP;
        this.communityCards = [];

        this.deck = new Deck();
        this.deck.shuffle();

        this.pot = new Pot();
        this.bettingSystem = new BettingSystem();

        for (const player of players) {
            player.resetForNewHand();
            // Players with no chips sit out
            if (player.chips <= 0) {
                player.setState(GameConfig.PLAYER_STATES.SITTING_OUT);
            }
        }

        this.rotateDealer(players);
        players[this.dealerIndex].isDealer = true;

        const positions = this.bettingSystem.initialize(
            players,
            this.dealerIndex,
            smallBlind,
            bigBlind
        );

        for (const player of players) {
            if (player.isInHand) {
                const cards = this.deck.dealFaceDown(2);
                player.receiveCards(cards);
            }
        }

        this.events.emit('handStarted', {
            handNumber: this.handNumber,
            dealerIndex: this.dealerIndex,
            phase: this.phase
        });

        return {
            phase: this.phase,
            dealerIndex: this.dealerIndex,
            currentPlayerIndex: this.bettingSystem.currentPlayerIndex,
            pot: this.pot.totalPot
        };
    }

    rotateDealer(players) {
        this.dealerIndex = this.bettingSystem.getNextActiveIndex(players, this.dealerIndex);
        if (this.dealerIndex < 0) {
            this.dealerIndex = 0;
        }
        return this.dealerIndex;
    }

    processPlayerAction(players, player, action, amount = 0) {
        if (this.bettingSystem.currentPlayerIndex !== players.indexOf(player)) {
            return { error: 'Not player\'s turn' };
        }

        const previousBet = player.currentBet;
        const result = this.bettingSystem.processAction(players, player, action, amount);

        const betIncrease = player.currentBet - previousBet;
        if (betIncrease > 0) {
            this.pot.addContribution(player, betIncrease);
        }

        const activePlayers = this.bettingSystem.getActivePlayers(players);

        if (activePlayers.length === 1) {
            return this.endHandEarly(players, activePlayers[0]);
        }

        if (this.bettingSystem.isRoundComplete(players)) {
            return this.advancePhase(players);
        }

        return {
            phase: this.phase,
            currentPlayerIndex: this.bettingSystem.currentPlayerIndex,
            pot: this.pot.totalPot,
            isRoundComplete: false
        };
    }

    advancePhase(players) {
        // Check if only one player remains before advancing
        const inHand = players.filter(p => p.isInHand);
        if (inHand.length === 1) {
            return this.endHandEarly(players, inHand[0]);
        }

        switch (this.phase) {
            case GameConfig.GAME_PHASES.PRE_FLOP:
                return this.dealFlop(players);
            case GameConfig.GAME_PHASES.FLOP:
                return this.dealTurn(players);
            case GameConfig.GAME_PHASES.TURN:
                return this.dealRiver(players);
            case GameConfig.GAME_PHASES.RIVER:
                return this.showdown(players);
            default:
                return { error: 'Invalid phase' };
        }
    }

    // Check if all remaining players in hand are all-in (or at most 1 can act)
    allPlayersAllInOrOne(players) {
        const inHand = players.filter(p => p.isInHand);
        const canAct = inHand.filter(p => !p.isAllIn && p.chips > 0);
        return inHand.length >= 2 && canAct.length <= 1;
    }

    dealFlop(players) {
        this.phase = GameConfig.GAME_PHASES.FLOP;

        this.deck.burn();
        const flopCards = this.deck.dealFaceUp(3);
        this.communityCards.push(...flopCards);

        this.bettingSystem.startNewRound(players, this.dealerIndex);

        this.events.emit('communityCardsDealt', {
            phase: this.phase,
            cards: flopCards
        });

        // Auto-advance if all players are all-in
        if (this.allPlayersAllInOrOne(players) && this.bettingSystem.isRoundComplete(players)) {
            return this.advancePhase(players);
        }

        return {
            phase: this.phase,
            communityCards: this.communityCards,
            currentPlayerIndex: this.bettingSystem.currentPlayerIndex,
            pot: this.pot.totalPot
        };
    }

    dealTurn(players) {
        this.phase = GameConfig.GAME_PHASES.TURN;

        this.deck.burn();
        const turnCard = this.deck.dealFaceUp(1);
        this.communityCards.push(...turnCard);

        this.bettingSystem.startNewRound(players, this.dealerIndex);

        this.events.emit('communityCardsDealt', {
            phase: this.phase,
            cards: turnCard
        });

        // Auto-advance if all players are all-in
        if (this.allPlayersAllInOrOne(players) && this.bettingSystem.isRoundComplete(players)) {
            return this.advancePhase(players);
        }

        return {
            phase: this.phase,
            communityCards: this.communityCards,
            currentPlayerIndex: this.bettingSystem.currentPlayerIndex,
            pot: this.pot.totalPot
        };
    }

    dealRiver(players) {
        this.phase = GameConfig.GAME_PHASES.RIVER;

        this.deck.burn();
        const riverCard = this.deck.dealFaceUp(1);
        this.communityCards.push(...riverCard);

        this.bettingSystem.startNewRound(players, this.dealerIndex);

        this.events.emit('communityCardsDealt', {
            phase: this.phase,
            cards: riverCard
        });

        // Auto-advance if all players are all-in
        if (this.allPlayersAllInOrOne(players) && this.bettingSystem.isRoundComplete(players)) {
            return this.advancePhase(players);
        }

        return {
            phase: this.phase,
            communityCards: this.communityCards,
            currentPlayerIndex: this.bettingSystem.currentPlayerIndex,
            pot: this.pot.totalPot
        };
    }

    showdown(players) {
        this.phase = GameConfig.GAME_PHASES.SHOWDOWN;

        for (const player of players) {
            if (player.isInHand) {
                player.hand.cards.forEach(card => card.show());
            }
        }

        const winners = HandEvaluator.getWinners(players, this.communityCards);

        this.pot.calculateSidePots(players);
        const distributions = this.pot.distributeWinnings(winners, this.communityCards);

        this.events.emit('showdown', {
            winners: winners.map(w => ({
                player: w.player,
                hand: w.hand,
                description: HandEvaluator.getDescription(w.hand)
            })),
            distributions
        });

        this.phase = GameConfig.GAME_PHASES.HAND_COMPLETE;

        return {
            phase: this.phase,
            winners: winners.map(w => ({
                player: w.player,
                hand: w.hand,
                description: HandEvaluator.getDescription(w.hand)
            })),
            distributions,
            communityCards: this.communityCards
        };
    }

    endHandEarly(players, winner) {
        this.phase = GameConfig.GAME_PHASES.HAND_COMPLETE;

        winner.winChips(this.pot.totalPot);

        this.events.emit('handEnded', {
            winner: winner,
            amount: this.pot.totalPot,
            reason: 'all_others_folded'
        });

        return {
            phase: this.phase,
            winner: winner,
            amount: this.pot.totalPot,
            reason: 'all_others_folded'
        };
    }

    getCurrentPlayer(players) {
        if (!this.bettingSystem) return null;
        return this.bettingSystem.getCurrentPlayer(players);
    }

    getValidActions(player) {
        if (!this.bettingSystem) return [];
        return this.bettingSystem.getValidActions(player);
    }

    getPotAmount() {
        return this.pot ? this.pot.totalPot : 0;
    }

    getCommunityCards() {
        return this.communityCards;
    }

    getPhase() {
        return this.phase;
    }

    isHandInProgress() {
        return this.phase !== GameConfig.GAME_PHASES.WAITING &&
            this.phase !== GameConfig.GAME_PHASES.HAND_COMPLETE;
    }

    toJSON() {
        return {
            phase: this.phase,
            communityCards: this.communityCards.map(c => c.toJSON()),
            dealerIndex: this.dealerIndex,
            handNumber: this.handNumber,
            pot: this.pot ? this.pot.toJSON() : null,
            bettingSystem: this.bettingSystem ? this.bettingSystem.toJSON() : null
        };
    }

    static fromJSON(json, players) {
        const manager = new RoundManager();
        manager.phase = json.phase;
        manager.communityCards = json.communityCards.map(c => Card.fromJSON(c));
        manager.dealerIndex = json.dealerIndex;
        manager.handNumber = json.handNumber;

        if (json.pot) {
            manager.pot = Pot.fromJSON(json.pot, players);
        }

        if (json.bettingSystem) {
            manager.bettingSystem = BettingSystem.fromJSON(json.bettingSystem);
        }

        return manager;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = RoundManager;
}

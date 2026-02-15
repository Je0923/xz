class GameEngine {
    constructor(options = {}) {
        this.players = [];
        this.humanPlayer = null;
        this.roundManager = new RoundManager();
        this.aiStrategies = new Map();

        this.smallBlind = options.smallBlind || GameConfig.SMALL_BLIND;
        this.bigBlind = options.bigBlind || GameConfig.BIG_BLIND;

        this.state = GameConfig.GAME_PHASES.WAITING;
        this.isRunning = false;
        this.isPaused = false;

        this.events = new Helpers.EventEmitter();
        this._eventHandlers = [];
        this._bettingEventsSetup = false;

        this.setupEventForwarding();
    }

    setupEventForwarding() {
        const forwardEvent = (sourceEvent, targetEvent) => {
            const handler = (data) => this.events.emit(targetEvent, data);
            this.roundManager.events.on(sourceEvent, handler);
            this._eventHandlers.push({ emitter: this.roundManager.events, event: sourceEvent, handler });
        };

        forwardEvent('handStarted', Constants.EVENTS.ROUND_START);
        forwardEvent('handEnded', Constants.EVENTS.ROUND_END);
        forwardEvent('communityCardsDealt', Constants.EVENTS.COMMUNITY_CARDS);
        forwardEvent('showdown', Constants.EVENTS.WINNER_DETERMINED);
    }

    setupBettingEventForwarding() {
        if (this._bettingEventsSetup || !this.roundManager.bettingSystem) return;

        const actionHandler = (data) => this.events.emit(Constants.EVENTS.PLAYER_ACTION, data);
        const blindHandler = (data) => this.events.emit(Constants.EVENTS.BLIND_POSTED, data);

        this.roundManager.bettingSystem.events.on('actionProcessed', actionHandler);
        this.roundManager.bettingSystem.events.on('blindPosted', blindHandler);

        this._eventHandlers.push(
            { emitter: this.roundManager.bettingSystem.events, event: 'actionProcessed', handler: actionHandler },
            { emitter: this.roundManager.bettingSystem.events, event: 'blindPosted', handler: blindHandler }
        );

        this._bettingEventsSetup = true;
    }

    addPlayer(player) {
        if (this.players.length >= GameConfig.MAX_PLAYERS) {
            throw new Error('Maximum players reached');
        }

        player.seatIndex = this.players.length;
        this.players.push(player);

        if (!player.isAI && !this.humanPlayer) {
            this.humanPlayer = player;
        }

        if (player.isAI && player.aiDifficulty) {
            this.aiStrategies.set(player.id, new AIStrategy(player.aiDifficulty));
        }

        this.events.emit(Constants.EVENTS.PLAYER_JOIN, { player });

        return this;
    }

    removePlayer(playerId) {
        const index = this.players.findIndex(p => p.id === playerId);
        if (index === -1) return false;

        const player = this.players[index];
        this.players.splice(index, 1);

        for (let i = index; i < this.players.length; i++) {
            this.players[i].seatIndex = i;
        }

        this.events.emit(Constants.EVENTS.PLAYER_LEAVE, { player });

        return true;
    }

    createAIPlayers(count, difficulty = 'medium') {
        for (let i = 0; i < count; i++) {
            const ai = Player.createAI({ aiDifficulty: difficulty });
            this.addPlayer(ai);
        }
        return this;
    }

    startGame() {
        if (this.players.length < GameConfig.MIN_PLAYERS) {
            throw new Error(`Need at least ${GameConfig.MIN_PLAYERS} players to start`);
        }

        this.isRunning = true;
        this.state = GameConfig.GAME_PHASES.WAITING;

        this.events.emit(Constants.EVENTS.GAME_START, {
            players: this.players,
            smallBlind: this.smallBlind,
            bigBlind: this.bigBlind
        });

        this.startNewHand();

        return this;
    }

    startNewHand() {
        const activePlayers = this.getActivePlayers();

        if (activePlayers.length < GameConfig.MIN_PLAYERS) {
            this.endGame();
            return;
        }

        const result = this.roundManager.startNewHand(
            this.players,
            this.smallBlind,
            this.bigBlind
        );

        this.setupBettingEventForwarding();

        this.state = result.phase;

        this.events.emit(Constants.EVENTS.PHASE_CHANGE, {
            phase: this.state,
            pot: result.pot
        });

        this.checkAITurn();

        return result;
    }

    getActivePlayers() {
        return this.players.filter(p => p.chips > 0 || p.isInHand);
    }

    getCurrentPlayer() {
        return this.roundManager.getCurrentPlayer(this.players);
    }

    getValidActions(player) {
        return this.roundManager.getValidActions(player);
    }

    processAction(action, amount = 0) {
        const currentPlayer = this.getCurrentPlayer();

        if (!currentPlayer) {
            return { error: 'No current player' };
        }

        if (currentPlayer.isAI) {
            return { error: 'Cannot process action for AI player' };
        }

        return this.executeAction(currentPlayer, action, amount);
    }

    executeAction(player, action, amount = 0) {
        const result = this.roundManager.processPlayerAction(
            this.players,
            player,
            action,
            amount
        );

        if (result.error) {
            return result;
        }

        this.state = result.phase;

        this.events.emit(Constants.EVENTS.PHASE_CHANGE, {
            phase: this.state,
            pot: result.pot || this.getPotAmount()
        });

        if (this.state === GameConfig.GAME_PHASES.HAND_COMPLETE) {
            this.handleHandComplete(result);
        } else {
            this.checkAITurn();
        }

        return result;
    }

    async checkAITurn() {
        const currentPlayer = this.getCurrentPlayer();

        if (!currentPlayer || !this.isRunning || this.isPaused) {
            // If no current player but hand is still in progress, check for single winner or all-in
            if (!currentPlayer && this.isRunning && !this.isPaused &&
                this.roundManager.isHandInProgress()) {

                // Check if only one player remains in hand
                const inHand = this.players.filter(p => p.isInHand);
                if (inHand.length === 1) {
                    const result = this.roundManager.endHandEarly(this.players, inHand[0]);
                    this.state = result.phase;
                    this.events.emit(Constants.EVENTS.PHASE_CHANGE, {
                        phase: this.state,
                        pot: result.pot || this.getPotAmount()
                    });
                    this.handleHandComplete(result);
                    return;
                }

                // All remaining are all-in — auto-advance phases to showdown
                const result = this.roundManager.advancePhase(this.players);
                this.state = result.phase;

                this.events.emit(Constants.EVENTS.PHASE_CHANGE, {
                    phase: this.state,
                    pot: result.pot || this.getPotAmount()
                });

                if (this.state === GameConfig.GAME_PHASES.HAND_COMPLETE) {
                    this.handleHandComplete(result);
                }
            }
            return;
        }

        if (!currentPlayer.isAI) {
            return;
        }

        const thinkTime = Helpers.randomInt(
            GameConfig.AI_THINK_TIME_MIN,
            GameConfig.AI_THINK_TIME_MAX
        );

        await Helpers.delay(thinkTime);

        if (!this.isRunning || this.isPaused) return;

        const decision = this.makeAIDecision(currentPlayer);

        this.executeAction(currentPlayer, decision.action, decision.amount);
    }

    makeAIDecision(player) {
        const strategy = this.aiStrategies.get(player.id);
        const validActions = this.getValidActions(player);

        if (!strategy || validActions.length === 0) {
            return { action: GameConfig.ACTIONS.FOLD, amount: 0 };
        }

        const gameContext = {
            communityCards: this.roundManager.getCommunityCards(),
            potSize: this.getPotAmount(),
            currentBet: this.roundManager.bettingSystem?.currentBet || 0,
            playerCurrentBet: player.currentBet || 0,
            minRaise: 0,
            maxRaise: player.chips,
            position: this.getPlayerPosition(player),
            playersInHand: this.players.filter(p => p.isInHand).length,
            bettingHistory: []
        };

        const raiseAction = validActions.find(a => a.type === GameConfig.ACTIONS.RAISE);
        if (raiseAction) {
            gameContext.minRaise = raiseAction.minAmount;
            gameContext.maxRaise = raiseAction.maxAmount;
        }

        const callAction = validActions.find(a => a.type === GameConfig.ACTIONS.CALL);
        if (callAction) {
            gameContext.currentBet = callAction.amount;
        }

        return strategy.makeDecision(player, gameContext);
    }

    getPlayerPosition(player) {
        const activePlayers = this.players.filter(p => p.isInHand);
        const playerIndex = activePlayers.indexOf(player);
        const totalPlayers = activePlayers.length;

        if (totalPlayers <= 2) return 'heads-up';

        const positionRatio = playerIndex / totalPlayers;

        if (positionRatio < 0.33) return 'early';
        if (positionRatio < 0.67) return 'middle';
        return 'late';
    }

    calculatePotOdds(player) {
        const callAmount = this.roundManager.bettingSystem?.getCallAmount(player) || 0;
        const potSize = this.getPotAmount();

        return Helpers.calculatePotOdds(callAmount, potSize);
    }

    handleHandComplete(result) {
        this.events.emit(Constants.EVENTS.ROUND_END, result);

        const activePlayers = this.getActivePlayers();
        if (activePlayers.length < GameConfig.MIN_PLAYERS) {
            this.endGame();
            return;
        }

        const waitMs = (this._winWaitSeconds || 8) * 1000;
        setTimeout(() => {
            if (this.isRunning && !this.isPaused) {
                this.startNewHand();
            }
        }, waitMs);
    }

    pause() {
        this.isPaused = true;
        return this;
    }

    resume() {
        this.isPaused = false;
        this.checkAITurn();
        return this;
    }

    endGame() {
        this.isRunning = false;
        this.state = GameConfig.GAME_PHASES.WAITING;

        this.events.emit(Constants.EVENTS.GAME_END, {
            players: this.players
        });

        return this;
    }

    destroy() {
        this._eventHandlers.forEach(({ emitter, event, handler }) => {
            emitter.off(event, handler);
        });
        this._eventHandlers = [];

        this.events.removeAllListeners();

        this.aiStrategies.clear();
        this.players = [];
        this.humanPlayer = null;

        return this;
    }

    getPotAmount() {
        return this.roundManager.getPotAmount();
    }

    getCommunityCards() {
        return this.roundManager.getCommunityCards();
    }

    getPhase() {
        return this.state;
    }

    isPlayerTurn(player) {
        const current = this.getCurrentPlayer();
        return current && current.id === player.id;
    }

    toJSON() {
        return {
            players: this.players.map(p => p.toJSON()),
            state: this.state,
            smallBlind: this.smallBlind,
            bigBlind: this.bigBlind,
            isRunning: this.isRunning,
            isPaused: this.isPaused,
            roundManager: this.roundManager.toJSON()
        };
    }

    static fromJSON(json) {
        const engine = new GameEngine({
            smallBlind: json.smallBlind,
            bigBlind: json.bigBlind
        });

        engine.players = json.players.map(p => Player.fromJSON(p));
        engine.humanPlayer = engine.players.find(p => !p.isAI);
        engine.state = json.state;
        engine.isRunning = json.isRunning;
        engine.isPaused = json.isPaused;

        if (json.roundManager) {
            engine.roundManager = RoundManager.fromJSON(json.roundManager, engine.players);
        }

        engine.setupEventForwarding();

        return engine;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameEngine;
}

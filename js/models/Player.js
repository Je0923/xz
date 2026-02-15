class Player {
    constructor(options = {}) {
        this.id = options.id || Helpers.generateId();
        this.name = options.name || 'Player';
        this.chips = options.chips ?? GameConfig.STARTING_CHIPS;
        this.avatar = options.avatar || '🎮';
        this.isAI = options.isAI || false;
        this.aiDifficulty = options.aiDifficulty || GameConfig.AI_DEFAULT_DIFFICULTY;

        this.hand = new Hand();
        this.state = GameConfig.PLAYER_STATES.WAITING;
        this.seatIndex = options.seatIndex ?? -1;

        this.currentBet = 0;
        this.totalBetThisRound = 0;
        this.lastAction = null;
        this.isDealer = false;
        this.isSmallBlind = false;
        this.isBigBlind = false;

        this.events = new Helpers.EventEmitter();
    }

    get isActive() {
        return this.state === GameConfig.PLAYER_STATES.ACTIVE;
    }

    get isFolded() {
        return this.state === GameConfig.PLAYER_STATES.FOLDED;
    }

    get isAllIn() {
        return this.state === GameConfig.PLAYER_STATES.ALL_IN;
    }

    get isSittingOut() {
        return this.state === GameConfig.PLAYER_STATES.SITTING_OUT;
    }

    get isInHand() {
        return !this.isFolded && !this.isSittingOut;
    }

    get canAct() {
        return this.isActive && !this.isAllIn && this.chips > 0;
    }

    get hasCards() {
        return this.hand.size > 0;
    }

    get chipCount() {
        return this.chips;
    }

    setState(newState) {
        const oldState = this.state;
        this.state = newState;
        this.events.emit('stateChange', { oldState, newState, player: this });
        return this;
    }

    receiveCards(cards) {
        if (Array.isArray(cards)) {
            this.hand.addCards(cards);
        } else {
            this.hand.addCard(cards);
        }
        this.setState(GameConfig.PLAYER_STATES.ACTIVE);
        return this;
    }

    clearHand() {
        this.hand.clear();
        this.currentBet = 0;
        this.totalBetThisRound = 0;
        this.lastAction = null;
        return this;
    }

    canBet(amount) {
        return amount >= 0 && this.chips >= amount;
    }

    bet(amount) {
        if (!this.canBet(amount)) {
            throw new Error(`Cannot bet ${amount}: insufficient chips (${this.chips})`);
        }

        const actualBet = Math.min(amount, this.chips);
        this.chips -= actualBet;
        this.currentBet += actualBet;
        this.totalBetThisRound += actualBet;

        this.events.emit('chipsChanged', {
            player: this,
            amount: -actualBet,
            newTotal: this.chips
        });

        if (this.chips === 0) {
            this.setState(GameConfig.PLAYER_STATES.ALL_IN);
        }

        return actualBet;
    }

    fold() {
        this.lastAction = GameConfig.ACTIONS.FOLD;
        this.setState(GameConfig.PLAYER_STATES.FOLDED);
        this.events.emit('action', {
            player: this,
            action: GameConfig.ACTIONS.FOLD
        });
        return this;
    }

    check() {
        this.lastAction = GameConfig.ACTIONS.CHECK;
        this.events.emit('action', {
            player: this,
            action: GameConfig.ACTIONS.CHECK
        });
        return this;
    }

    call(amount) {
        const callAmount = Math.min(amount, this.chips);
        if (callAmount === 0) {
            // Already matches the current bet — treat as check-equivalent
            this.lastAction = GameConfig.ACTIONS.CALL;
            this.events.emit('action', {
                player: this,
                action: GameConfig.ACTIONS.CALL,
                amount: 0
            });
            return 0;
        }
        const actualBet = this.bet(callAmount);
        this.lastAction = GameConfig.ACTIONS.CALL;
        this.events.emit('action', {
            player: this,
            action: GameConfig.ACTIONS.CALL,
            amount: actualBet
        });
        return actualBet;
    }

    raise(amount) {
        const actualBet = this.bet(amount);
        this.lastAction = GameConfig.ACTIONS.RAISE;
        this.events.emit('action', {
            player: this,
            action: GameConfig.ACTIONS.RAISE,
            amount: actualBet
        });
        return actualBet;
    }

    allIn() {
        const amount = this.chips;
        this.bet(amount);
        this.lastAction = GameConfig.ACTIONS.ALL_IN;
        this.events.emit('action', {
            player: this,
            action: GameConfig.ACTIONS.ALL_IN,
            amount: amount
        });
        return amount;
    }

    winChips(amount) {
        this.chips += amount;
        this.events.emit('chipsChanged', {
            player: this,
            amount: amount,
            newTotal: this.chips
        });
        this.events.emit('win', {
            player: this,
            amount: amount
        });
        return this;
    }

    resetForNewHand() {
        this.clearHand();
        this.setState(GameConfig.PLAYER_STATES.WAITING);
        this.isDealer = false;
        this.isSmallBlind = false;
        this.isBigBlind = false;
        return this;
    }

    resetForNewRound() {
        this.currentBet = 0;
        this.lastAction = null;
        if (this.state === GameConfig.PLAYER_STATES.ALL_IN) {
            this.setState(GameConfig.PLAYER_STATES.ACTIVE);
        }
        return this;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            chips: this.chips,
            avatar: this.avatar,
            isAI: this.isAI,
            aiDifficulty: this.aiDifficulty,
            state: this.state,
            seatIndex: this.seatIndex,
            currentBet: this.currentBet,
            totalBetThisRound: this.totalBetThisRound,
            lastAction: this.lastAction,
            isDealer: this.isDealer,
            isSmallBlind: this.isSmallBlind,
            isBigBlind: this.isBigBlind,
            hand: this.hand.toJSON()
        };
    }

    static fromJSON(json) {
        const player = new Player({
            id: json.id,
            name: json.name,
            chips: json.chips,
            avatar: json.avatar,
            isAI: json.isAI,
            aiDifficulty: json.aiDifficulty,
            seatIndex: json.seatIndex
        });

        player.state = json.state;
        player.currentBet = json.currentBet;
        player.totalBetThisRound = json.totalBetThisRound;
        player.lastAction = json.lastAction;
        player.isDealer = json.isDealer;
        player.isSmallBlind = json.isSmallBlind;
        player.isBigBlind = json.isBigBlind;
        player.hand = Hand.fromJSON(json.hand);

        return player;
    }

    static createAI(options = {}) {
        const avatars = ['🤖', '🧠', '👾', '🎮', '🎲', '💎', '🔥', '⚡', '🎯', '🃏'];
        const names = [
            'AlphaBot', 'DeepStack', 'Libratus', 'Pluribus', 'Snowie',
            'Polaris', 'Claudico', 'Tartanian', 'Hyperborean', 'Slumbot'
        ];

        return new Player({
            ...options,
            name: options.name || names[Math.floor(Math.random() * names.length)],
            avatar: options.avatar || avatars[Math.floor(Math.random() * avatars.length)],
            isAI: true,
            aiDifficulty: options.aiDifficulty || GameConfig.AI_DEFAULT_DIFFICULTY
        });
    }

    static createHuman(options = {}) {
        return new Player({
            ...options,
            isAI: false
        });
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Player;
}

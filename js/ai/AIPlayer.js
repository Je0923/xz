class AIPlayer extends Player {
    constructor(options = {}) {
        super({
            ...options,
            isAI: true
        });
        
        this.strategy = new AIStrategy(options.aiDifficulty || 'medium');
        this.thinkTime = options.thinkTime || Helpers.randomInt(
            GameConfig.AI_THINK_TIME_MIN,
            GameConfig.AI_THINK_TIME_MAX
        );
    }
    
    async decide(gameContext) {
        await Helpers.delay(this.thinkTime);
        
        const decision = this.strategy.makeDecision(this, gameContext);
        
        return decision;
    }
    
    setDifficulty(difficulty) {
        this.aiDifficulty = difficulty;
        this.strategy = new AIStrategy(difficulty);
        return this;
    }
    
    static create(options = {}) {
        return new AIPlayer(options);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIPlayer;
}

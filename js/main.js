class Game {
    constructor() {
        this.engine = null;
        this.ui = null;
        this.interaction = null;
        this.storage = null;
        this.sound = null;
        this.feedback = null;

        this.settings = { ...GameConfig.DEFAULT_SETTINGS };
        this.statistics = null;
    }

    async initialize() {
        this.storage = new GameStorage();
        this.settings = this.storage.loadSettings();
        this.statistics = this.storage.loadStatistics();

        // Initialize i18n
        I18n.setLanguage(this.settings.language || 'zh');

        this.sound = new SoundManager();
        await this.sound.initialize();
        this.sound.setEnabled(this.settings.soundEnabled);
        this.sound.setVolume(this.settings.soundVolume);

        this.feedback = new FeedbackManager(this.sound);

        this.engine = new GameEngine({
            smallBlind: GameConfig.SMALL_BLIND,
            bigBlind: GameConfig.BIG_BLIND
        });

        this.setupNewGame();

        this.ui = new UIManager(this.engine);
        this.interaction = new InteractionManager(this.engine, this.ui);

        this.ui.initialize();
        this.interaction.initialize();

        // Apply winWaitSeconds to engine and UI
        const winWait = this.settings.winWaitSeconds || 8;
        this.engine._winWaitSeconds = winWait;
        this.ui._winWaitSeconds = winWait;

        this.setupEventListeners();
        this.setupSidePanel();
        this.setupSettingsModal();

        this.ui.showMessage(I18n.t('msg.welcome'), 'info');

        console.log('Texas Hold\'em Poker initialized');
        console.log('Project Structure:', this.getProjectStructure());
    }

    setupEventListeners() {
        this.engine.events.on(Constants.EVENTS.PLAYER_ACTION, (data) => {
            if (data.player === this.engine.humanPlayer) {
                this.feedback.onAction(data.action);
            }
        });

        this.engine.events.on(Constants.EVENTS.WINNER_DETERMINED, (data) => {
            if (data.winners && data.winners.length > 0) {
                const isHumanWinner = data.winners.some(w => w.player === this.engine.humanPlayer);
                if (isHumanWinner) {
                    this.feedback.onWin();
                    this.updateStatistics(data);
                } else if (this.engine.humanPlayer) {
                    this.feedback.onLose();
                }
            }
        });

        this.engine.events.on(Constants.EVENTS.COMMUNITY_CARDS, () => {
            this.feedback.onCardDeal();
        });

        this.engine.events.on('blindPosted', () => {
            this.feedback.onChipMove();
        });

        this.engine.events.on(Constants.EVENTS.ROUND_END, () => {
            this.updatePlayerChipsDisplay();
        });
    }

    setupSidePanel() {
        const settingsBtn = document.getElementById('btn-settings');
        const soundBtn = document.getElementById('btn-sound');
        const fullscreenBtn = document.getElementById('btn-fullscreen');
        const helpBtn = document.getElementById('btn-help');
        const pauseBtn = document.getElementById('btn-pause');

        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => this.showSettings());
        }

        if (soundBtn) {
            soundBtn.addEventListener('click', () => this.toggleSound());
        }

        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
        }

        if (helpBtn) {
            helpBtn.addEventListener('click', () => this.showHelp());
        }

        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => {
                this.interaction.togglePause();
                pauseBtn.querySelector('span').textContent =
                    this.engine.isPaused ? '▶️' : '⏸️';
            });
        }
    }

    setupNewGame() {
        const humanPlayer = Player.createHuman({
            name: 'You',
            chips: GameConfig.STARTING_CHIPS,
            avatar: '🎮'
        });

        this.engine.addPlayer(humanPlayer);

        const aiCount = GameConfig.PLAYER_COUNT - 1;
        const difficulties = ['easy', 'medium', 'medium', 'hard', 'hard'];

        for (let i = 0; i < aiCount; i++) {
            const ai = Player.createAI({
                aiDifficulty: difficulties[i % difficulties.length]
            });
            this.engine.addPlayer(ai);
        }

        this.engine.startGame();
        this.updatePlayerChipsDisplay();
    }

    updatePlayerChipsDisplay() {
        const chipsElement = document.getElementById('player-chips');
        if (chipsElement && this.engine.humanPlayer) {
            chipsElement.textContent = Helpers.formatChips(this.engine.humanPlayer.chips);
        }
    }

    updateStatistics(result) {
        if (!this.engine.humanPlayer) return;

        const handRank = result.winners[0]?.hand?.rank;

        this.statistics = this.storage.updateStatistics(this.statistics, {
            isWinner: true,
            amount: this.engine.getPotAmount(),
            handRank: handRank
        });
    }

    toggleSound() {
        const enabled = this.sound.toggle();
        this.settings.soundEnabled = enabled;
        this.storage.saveSettings(this.settings);

        const soundBtn = document.getElementById('btn-sound');
        if (soundBtn) {
            soundBtn.querySelector('span').textContent = enabled ? '🔊' : '🔇';
        }

        // Update settings modal toggle if open
        const soundToggle = document.getElementById('settings-sound-toggle');
        if (soundToggle) {
            soundToggle.classList.toggle('active', enabled);
        }

        this.ui.showMessage(enabled ? I18n.t('msg.sound_on') : I18n.t('msg.sound_off'), 'info');
    }

    toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.warn('Fullscreen error:', err);
            });
        } else {
            document.exitFullscreen();
        }
    }

    showSettings() {
        const modal = document.getElementById('settings-modal');
        if (!modal) return;

        // Update states
        const langZh = document.getElementById('lang-zh');
        const langEn = document.getElementById('lang-en');
        if (langZh) langZh.classList.toggle('active', I18n.currentLanguage === 'zh');
        if (langEn) langEn.classList.toggle('active', I18n.currentLanguage === 'en');

        const soundToggle = document.getElementById('settings-sound-toggle');
        if (soundToggle) soundToggle.classList.toggle('active', this.settings.soundEnabled);

        const volumeSlider = document.getElementById('settings-volume');
        if (volumeSlider) volumeSlider.value = Math.round(this.settings.soundVolume * 100);

        const volumeVal = document.getElementById('settings-volume-val');
        if (volumeVal) volumeVal.textContent = Math.round(this.settings.soundVolume * 100) + '%';

        const winWaitSlider = document.getElementById('settings-win-wait');
        const winWaitVal = document.getElementById('settings-win-wait-val');
        const wwVal = this.settings.winWaitSeconds || 8;
        if (winWaitSlider) winWaitSlider.value = wwVal;
        if (winWaitVal) winWaitVal.textContent = wwVal + 's';

        modal.style.display = 'flex';
    }

    hideSettings() {
        const modal = document.getElementById('settings-modal');
        if (modal) modal.style.display = 'none';
    }

    setupSettingsModal() {
        const modal = document.getElementById('settings-modal');
        const closeBtn = document.getElementById('settings-close-btn');
        const langZh = document.getElementById('lang-zh');
        const langEn = document.getElementById('lang-en');
        const soundToggle = document.getElementById('settings-sound-toggle');
        const volumeSlider = document.getElementById('settings-volume');

        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hideSettings());
        }

        // Close on overlay click
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) this.hideSettings();
            });
        }

        // Language switch
        if (langZh) {
            langZh.addEventListener('click', () => {
                I18n.setLanguage('zh');
                this.settings.language = 'zh';
                this.storage.saveSettings(this.settings);
                langZh.classList.add('active');
                if (langEn) langEn.classList.remove('active');
                // Update game info
                this.ui.updateGameInfo();
            });
        }

        if (langEn) {
            langEn.addEventListener('click', () => {
                I18n.setLanguage('en');
                this.settings.language = 'en';
                this.storage.saveSettings(this.settings);
                if (langZh) langZh.classList.remove('active');
                langEn.classList.add('active');
                // Update game info
                this.ui.updateGameInfo();
            });
        }

        // Sound toggle
        if (soundToggle) {
            soundToggle.addEventListener('click', () => {
                this.toggleSound();
            });
        }

        // Volume slider
        if (volumeSlider) {
            volumeSlider.addEventListener('input', (e) => {
                const volume = parseInt(e.target.value) / 100;
                this.sound.setVolume(volume);
                this.settings.soundVolume = volume;
                this.storage.saveSettings(this.settings);

                const volumeVal = document.getElementById('settings-volume-val');
                if (volumeVal) volumeVal.textContent = e.target.value + '%';
            });
        }

        // Win wait slider
        const winWaitSlider = document.getElementById('settings-win-wait');
        if (winWaitSlider) {
            winWaitSlider.addEventListener('input', (e) => {
                const sec = parseInt(e.target.value);
                this.settings.winWaitSeconds = sec;
                this.engine._winWaitSeconds = sec;
                this.ui._winWaitSeconds = sec;
                this.storage.saveSettings(this.settings);

                const winWaitVal = document.getElementById('settings-win-wait-val');
                if (winWaitVal) winWaitVal.textContent = sec + 's';
            });
        }
    }

    showHelp() {
        const helpText = `
            Keyboard Shortcuts:
            F - Fold
            C - Check
            A - Call
            R - Raise
            L - All-In
            ESC - Pause
            
            Hand Rankings:
            1. Royal Flush
            2. Straight Flush
            3. Four of a Kind
            4. Full House
            5. Flush
            6. Straight
            7. Three of a Kind
            8. Two Pair
            9. One Pair
            10. High Card
        `;
        console.log(helpText);
        this.ui.showMessage('Check console for help!', 'info');
    }

    restart() {
        this.engine.endGame();

        this.engine.players.forEach(p => {
            p.chips = GameConfig.STARTING_CHIPS;
            p.resetForNewHand();
        });

        this.engine.startGame();
        this.updatePlayerChipsDisplay();

        this.ui.showMessage(I18n.t('msg.new_game'), 'info');
    }

    saveGame() {
        const saved = this.storage.saveGameState(this.engine);
        if (saved) {
            this.ui.showMessage('Game saved!', 'success');
        } else {
            this.ui.showMessage('Failed to save game', 'error');
        }
    }

    loadGame() {
        const state = this.storage.loadGameState();
        if (state) {
            this.engine = GameEngine.fromJSON(state);
            this.ui.engine = this.engine;
            this.interaction.engine = this.engine;
            this.ui.showMessage('Game loaded!', 'success');
            this.updatePlayerChipsDisplay();
        } else {
            this.ui.showMessage('No saved game found', 'warning');
        }
    }

    getProjectStructure() {
        return {
            config: ['game.config.js'],
            utils: ['constants.js', 'helpers.js', 'StorageManager.js', 'SoundManager.js'],
            models: ['Card.js', 'Deck.js', 'Hand.js', 'Player.js', 'Pot.js'],
            core: ['GameEngine.js', 'HandEvaluator.js', 'BettingSystem.js', 'RoundManager.js'],
            ai: ['AIPlayer.js', 'AIStrategy.js'],
            ui: ['UIManager.js', 'TableRenderer.js', 'CardRenderer.js', 'PlayerPanel.js', 'MessageDisplay.js', 'InteractionManager.js']
        };
    }

    destroy() {
        if (this.engine) {
            this.engine.endGame();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
    window.game.initialize();
});

class StorageManager {
    constructor() {
        this.isAvailable = this.checkAvailability();
    }
    
    checkAvailability() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            return false;
        }
    }
    
    save(key, data) {
        if (!this.isAvailable) {
            console.warn('LocalStorage not available');
            return false;
        }
        
        try {
            const serialized = JSON.stringify(data);
            localStorage.setItem(key, serialized);
            return true;
        } catch (e) {
            console.error('Failed to save data:', e);
            return false;
        }
    }
    
    load(key) {
        if (!this.isAvailable) {
            return null;
        }
        
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Failed to load data:', e);
            return null;
        }
    }
    
    remove(key) {
        if (!this.isAvailable) return false;
        
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            return false;
        }
    }
    
    clear() {
        if (!this.isAvailable) return false;
        
        try {
            localStorage.clear();
            return true;
        } catch (e) {
            return false;
        }
    }
}

class GameStorage {
    constructor() {
        this.storage = new StorageManager();
    }
    
    savePlayerData(player) {
        const data = {
            id: player.id,
            name: player.name,
            chips: player.chips,
            avatar: player.avatar,
            statistics: player.statistics || this.getDefaultStatistics()
        };
        
        return this.storage.save(GameConfig.STORAGE_KEYS.PLAYER_DATA, data);
    }
    
    loadPlayerData() {
        return this.storage.load(GameConfig.STORAGE_KEYS.PLAYER_DATA);
    }
    
    saveGameState(gameEngine) {
        const state = {
            version: GameConfig.VERSION,
            timestamp: Date.now(),
            players: gameEngine.players.map(p => p.toJSON()),
            state: gameEngine.state,
            smallBlind: gameEngine.smallBlind,
            bigBlind: gameEngine.bigBlind,
            roundManager: gameEngine.roundManager.toJSON()
        };
        
        return this.storage.save(GameConfig.STORAGE_KEYS.GAME_STATE, state);
    }
    
    loadGameState() {
        const state = this.storage.load(GameConfig.STORAGE_KEYS.GAME_STATE);
        
        if (!state) return null;
        
        if (state.version !== GameConfig.VERSION) {
            console.warn('Saved game version mismatch');
            return null;
        }
        
        return state;
    }
    
    saveSettings(settings) {
        return this.storage.save(GameConfig.STORAGE_KEYS.SETTINGS, settings);
    }
    
    loadSettings() {
        const settings = this.storage.load(GameConfig.STORAGE_KEYS.SETTINGS);
        return settings || { ...GameConfig.DEFAULT_SETTINGS };
    }
    
    saveStatistics(statistics) {
        return this.storage.save(GameConfig.STORAGE_KEYS.STATISTICS, statistics);
    }
    
    loadStatistics() {
        return this.storage.load(GameConfig.STORAGE_KEYS.STATISTICS) || this.getDefaultStatistics();
    }
    
    getDefaultStatistics() {
        return {
            handsPlayed: 0,
            handsWon: 0,
            biggestPot: 0,
            totalWinnings: 0,
            totalLosses: 0,
            bestHand: null,
            royalFlushes: 0,
            straightFlushes: 0,
            fourOfAKinds: 0,
            fullHouses: 0,
            flushes: 0,
            straights: 0,
            threeOfAKinds: 0,
            twoPairs: 0,
            onePairs: 0,
            highCards: 0
        };
    }
    
    updateStatistics(currentStats, handResult) {
        const stats = { ...currentStats };
        
        stats.handsPlayed++;
        
        if (handResult.isWinner) {
            stats.handsWon++;
            stats.totalWinnings += handResult.amount;
            
            if (handResult.amount > stats.biggestPot) {
                stats.biggestPot = handResult.amount;
            }
        } else {
            stats.totalLosses += handResult.amount || 0;
        }
        
        if (handResult.handRank) {
            switch (handResult.handRank) {
                case GameConfig.HAND_RANKINGS.ROYAL_FLUSH:
                    stats.royalFlushes++;
                    break;
                case GameConfig.HAND_RANKINGS.STRAIGHT_FLUSH:
                    stats.straightFlushes++;
                    break;
                case GameConfig.HAND_RANKINGS.FOUR_OF_A_KIND:
                    stats.fourOfAKinds++;
                    break;
                case GameConfig.HAND_RANKINGS.FULL_HOUSE:
                    stats.fullHouses++;
                    break;
                case GameConfig.HAND_RANKINGS.FLUSH:
                    stats.flushes++;
                    break;
                case GameConfig.HAND_RANKINGS.STRAIGHT:
                    stats.straights++;
                    break;
                case GameConfig.HAND_RANKINGS.THREE_OF_A_KIND:
                    stats.threeOfAKinds++;
                    break;
                case GameConfig.HAND_RANKINGS.TWO_PAIR:
                    stats.twoPairs++;
                    break;
                case GameConfig.HAND_RANKINGS.ONE_PAIR:
                    stats.onePairs++;
                    break;
                case GameConfig.HAND_RANKINGS.HIGH_CARD:
                    stats.highCards++;
                    break;
            }
        }
        
        this.saveStatistics(stats);
        
        return stats;
    }
    
    hasSavedGame() {
        const state = this.loadGameState();
        return state !== null;
    }
    
    clearSavedGame() {
        this.storage.remove(GameConfig.STORAGE_KEYS.GAME_STATE);
    }
    
    clearAllData() {
        this.storage.remove(GameConfig.STORAGE_KEYS.PLAYER_DATA);
        this.storage.remove(GameConfig.STORAGE_KEYS.GAME_STATE);
        this.storage.remove(GameConfig.STORAGE_KEYS.SETTINGS);
        this.storage.remove(GameConfig.STORAGE_KEYS.STATISTICS);
    }
    
    exportData() {
        return {
            playerData: this.loadPlayerData(),
            gameState: this.loadGameState(),
            settings: this.loadSettings(),
            statistics: this.loadStatistics(),
            exportDate: new Date().toISOString()
        };
    }
    
    importData(data) {
        try {
            if (data.playerData) {
                this.storage.save(GameConfig.STORAGE_KEYS.PLAYER_DATA, data.playerData);
            }
            if (data.settings) {
                this.storage.save(GameConfig.STORAGE_KEYS.SETTINGS, data.settings);
            }
            if (data.statistics) {
                this.storage.save(GameConfig.STORAGE_KEYS.STATISTICS, data.statistics);
            }
            return true;
        } catch (e) {
            console.error('Failed to import data:', e);
            return false;
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { StorageManager, GameStorage };
}

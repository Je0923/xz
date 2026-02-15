const GameConfig = {
    GAME_NAME: 'Texas Hold\'em Poker',
    VERSION: '1.0.0',

    PLAYER_COUNT: 6,
    STARTING_CHIPS: 10000,
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 9,

    SMALL_BLIND: 25,
    BIG_BLIND: 50,
    BLIND_INCREASE_INTERVAL: 10,
    BLIND_INCREASE_FACTOR: 1.5,

    TURN_TIME_LIMIT: 30000,
    WARNING_TIME: 10000,

    MIN_RAISE_MULTIPLIER: 1,
    ANTE_ENABLED: false,
    ANTE_AMOUNT: 0,

    AI_THINK_TIME_MIN: 500,
    AI_THINK_TIME_MAX: 2000,
    AI_DEFAULT_DIFFICULTY: 'medium',

    ANIMATION_DURATION: 300,
    CARD_DEAL_DELAY: 150,
    CHIP_MOVE_DURATION: 400,

    SUITS: ['hearts', 'diamonds', 'clubs', 'spades'],
    SUIT_SYMBOLS: {
        hearts: '♥',
        diamonds: '♦',
        clubs: '♣',
        spades: '♠'
    },
    SUIT_COLORS: {
        hearts: '#DC2626',
        diamonds: '#DC2626',
        clubs: '#1F2937',
        spades: '#1F2937'
    },
    RANKS: ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'],
    RANK_VALUES: {
        '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
        '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
    },

    HAND_RANKINGS: {
        HIGH_CARD: 1,
        ONE_PAIR: 2,
        TWO_PAIR: 3,
        THREE_OF_A_KIND: 4,
        STRAIGHT: 5,
        FLUSH: 6,
        FULL_HOUSE: 7,
        FOUR_OF_A_KIND: 8,
        STRAIGHT_FLUSH: 9,
        ROYAL_FLUSH: 10
    },

    HAND_NAMES: {
        1: 'High Card',
        2: 'One Pair',
        3: 'Two Pair',
        4: 'Three of a Kind',
        5: 'Straight',
        6: 'Flush',
        7: 'Full House',
        8: 'Four of a Kind',
        9: 'Straight Flush',
        10: 'Royal Flush'
    },

    PLAYER_STATES: {
        WAITING: 'waiting',
        ACTIVE: 'active',
        FOLDED: 'folded',
        ALL_IN: 'all_in',
        SITTING_OUT: 'sitting_out'
    },

    GAME_PHASES: {
        WAITING: 'waiting',
        PRE_FLOP: 'pre_flop',
        FLOP: 'flop',
        TURN: 'turn',
        RIVER: 'river',
        SHOWDOWN: 'showdown',
        HAND_COMPLETE: 'hand_complete'
    },

    ACTIONS: {
        FOLD: 'fold',
        CHECK: 'check',
        CALL: 'call',
        BET: 'bet',
        RAISE: 'raise',
        ALL_IN: 'all_in'
    },

    STORAGE_KEYS: {
        PLAYER_DATA: 'texas_holdem_player',
        GAME_STATE: 'texas_holdem_game',
        SETTINGS: 'texas_holdem_settings',
        STATISTICS: 'texas_holdem_stats'
    },

    DEFAULT_SETTINGS: {
        soundEnabled: true,
        soundVolume: 0.7,
        animationsEnabled: true,
        autoMuck: true,
        showPotOdds: true,
        theme: 'dark',
        language: 'zh',
        winWaitSeconds: 8
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameConfig;
}

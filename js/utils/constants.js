const Constants = {
    CSS_CLASSES: {
        CARD: 'card',
        CARD_RED: 'red',
        CARD_BLACK: 'black',
        CARD_BACK: 'card-back',
        CARD_FACE_DOWN: 'face-down',
        PLAYER_SLOT: 'player-slot',
        PLAYER_ACTIVE: 'active',
        PLAYER_FOLDED: 'folded',
        PLAYER_ALL_IN: 'all-in',
        COMMUNITY_CARDS: 'community-cards',
        POT_DISPLAY: 'pot-display',
        ACTION_BUTTONS: 'action-buttons',
        CHIP_STACK: 'chip-stack',
        DEALER_BUTTON: 'dealer-button'
    },
    
    EVENTS: {
        GAME_START: 'game:start',
        GAME_END: 'game:end',
        ROUND_START: 'round:start',
        ROUND_END: 'round:end',
        PHASE_CHANGE: 'game:phase_change',
        PLAYER_JOIN: 'player:join',
        PLAYER_LEAVE: 'player:leave',
        PLAYER_ACTION: 'player:action',
        PLAYER_TURN: 'player:turn',
        CARD_DEALT: 'card:dealt',
        COMMUNITY_CARDS: 'cards:community',
        POT_UPDATE: 'pot:update',
        WINNER_DETERMINED: 'game:winner',
        CHIPS_CHANGED: 'player:chips_changed',
        BLIND_POSTED: 'game:blind_posted'
    },
    
    ANIMATIONS: {
        DEAL_CARD: 'deal-card',
        FLIP_CARD: 'flip-card',
        MOVE_CHIPS: 'move-chips',
        WINNER_HIGHLIGHT: 'winner-highlight',
        FADE_IN: 'fade-in',
        FADE_OUT: 'fade-out',
        SLIDE_IN: 'slide-in',
        PULSE: 'pulse'
    },
    
    Z_INDEX: {
        TABLE: 1,
        COMMUNITY_CARDS: 10,
        PLAYER_CARDS: 5,
        CHIPS: 15,
        DEALER_BUTTON: 20,
        MESSAGE: 100,
        MODAL: 200,
        TOOLTIP: 300
    },
    
    TIMEOUTS: {
        MESSAGE_DISPLAY: 3000,
        WINNER_DISPLAY: 5000,
        CARD_FLIP: 300,
        AI_ACTION_DELAY: 1000
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Constants;
}

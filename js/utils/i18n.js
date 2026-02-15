const I18n = {
    currentLanguage: 'zh',

    translations: {
        zh: {
            // Header
            'logo.text': 'Texas Hold\'em',

            // Game info
            'game.blinds': '盲注:',
            'game.phase': '阶段:',
            'game.hand': '手牌:',

            // Phases
            'phase.waiting': '等待中',
            'phase.pre_flop': '翻牌前',
            'phase.flop': '翻牌',
            'phase.turn': '转牌',
            'phase.river': '河牌',
            'phase.showdown': '摊牌',
            'phase.hand_complete': '本手完成',

            // Action buttons
            'action.fold': '弃牌',
            'action.check': '过牌',
            'action.call': '跟注',
            'action.raise': '加注',
            'action.allin': 'All-In',

            // Chat
            'chat.title': '💬 聊天',
            'chat.players': '位玩家',
            'chat.placeholder': '输入消息...',
            'chat.hi': '👋 你好',
            'chat.nh': '👏 好牌',
            'chat.gl': '💪 加油',
            'chat.gg': '🎉 GG',
            'chat.opened': '聊天面板已打开',
            'chat.closed': '聊天面板已关闭',

            // Side panel
            'panel.settings': '设置',
            'panel.sound': '音效',
            'panel.fullscreen': '全屏',
            'panel.help': '帮助',
            'panel.chat': '聊天',

            // Settings modal
            'settings.title': '⚙️ 设置',
            'settings.language': '语言',
            'settings.sound': '游戏音效',
            'settings.volume': '音量',
            'settings.close': '关闭',
            'settings.on': '开',
            'settings.off': '关',

            // Messages
            'msg.welcome': '欢迎来到德州扑克！',
            'msg.game_started': '游戏开始！',
            'msg.hand': '第 #{num} 手',
            'msg.wins': '{name} 赢得 {amount}！',
            'msg.folds': '弃牌',
            'msg.checks': '过牌',
            'msg.calls': '跟注 {amount}',
            'msg.raises': '加注到 {amount}',
            'msg.all_in': '全下 {amount}',
            'msg.small_blind': '{name} 小盲注: {amount}',
            'msg.big_blind': '{name} 大盲注: {amount}',
            'msg.sound_on': '音效开启',
            'msg.sound_off': '音效关闭',
            'msg.new_game': '新游戏已开始！',
            'msg.game_saved': '游戏已保存！',
            'msg.game_loaded': '游戏已加载！',
            'msg.no_saved_game': '未找到存档',
            'msg.save_failed': '保存失败',
            'msg.raise_not_available': '无法加注',
            'msg.select_raise': '请选择加注金额',
            'msg.error': '发生错误',
            'msg.game_paused': '游戏暂停',
            'msg.game_resumed': '游戏继续',
            'msg.busted': '已出局',

            // Settings
            'settings.win_wait': '赢牌等待(秒)',

            // Pot
            'pot.label': '总底池',

            // Winner
            'winner.text': '🎉 {name} 获胜！',

            // Misc
            'label.you': '你',

            // Hand types
            'hand.royal_flush': '皇家同花顺',
            'hand.straight_flush': '同花顺，{card}最大',
            'hand.four_kind': '四条{card}',
            'hand.full_house': '葫芦，{card1}带{card2}',
            'hand.flush': '同花，{card}最大',
            'hand.straight': '顺子，{card}最大',
            'hand.three_kind': '三条{card}',
            'hand.two_pair': '两对，{card1}和{card2}',
            'hand.one_pair': '一对{card}',
            'hand.high_card': '{card}最大',
            'hand.unknown': '未知牌型',

            // Card names
            'card.14': 'A',
            'card.13': 'K',
            'card.12': 'Q',
            'card.11': 'J',
            'card.10': '10',
            'card.9': '9',
            'card.8': '8',
            'card.7': '7',
            'card.6': '6',
            'card.5': '5',
            'card.4': '4',
            'card.3': '3',
            'card.2': '2'
        },

        en: {
            // Header
            'logo.text': 'Texas Hold\'em',

            // Game info
            'game.blinds': 'Blinds:',
            'game.phase': 'Phase:',
            'game.hand': 'Hand:',

            // Phases
            'phase.waiting': 'Waiting',
            'phase.pre_flop': 'Pre-Flop',
            'phase.flop': 'Flop',
            'phase.turn': 'Turn',
            'phase.river': 'River',
            'phase.showdown': 'Showdown',
            'phase.hand_complete': 'Hand Complete',

            // Action buttons
            'action.fold': 'Fold',
            'action.check': 'Check',
            'action.call': 'Call',
            'action.raise': 'Raise',
            'action.allin': 'All-In',

            // Chat
            'chat.title': '💬 Chat',
            'chat.players': ' players',
            'chat.placeholder': 'Type a message...',
            'chat.hi': '👋 Hi',
            'chat.nh': '👏 NH',
            'chat.gl': '💪 GL',
            'chat.gg': '🎉 GG',
            'chat.opened': 'Chat panel opened',
            'chat.closed': 'Chat panel closed',

            // Side panel
            'panel.settings': 'Settings',
            'panel.sound': 'Sound',
            'panel.fullscreen': 'Fullscreen',
            'panel.help': 'Help',
            'panel.chat': 'Chat',

            // Settings modal
            'settings.title': '⚙️ Settings',
            'settings.language': 'Language',
            'settings.sound': 'Game Sound',
            'settings.volume': 'Volume',
            'settings.close': 'Close',
            'settings.on': 'On',
            'settings.off': 'Off',

            // Messages
            'msg.welcome': 'Welcome to Texas Hold\'em!',
            'msg.game_started': 'Game Started!',
            'msg.hand': 'Hand #{num}',
            'msg.wins': '{name} wins {amount}!',
            'msg.folds': 'folds',
            'msg.checks': 'checks',
            'msg.calls': 'calls {amount}',
            'msg.raises': 'raises to {amount}',
            'msg.all_in': 'goes all-in with {amount}',
            'msg.small_blind': '{name} posts Small Blind: {amount}',
            'msg.big_blind': '{name} posts Big Blind: {amount}',
            'msg.sound_on': 'Sound On',
            'msg.sound_off': 'Sound Off',
            'msg.new_game': 'New game started!',
            'msg.game_saved': 'Game saved!',
            'msg.game_loaded': 'Game loaded!',
            'msg.no_saved_game': 'No saved game found',
            'msg.save_failed': 'Failed to save game',
            'msg.raise_not_available': 'Raise is not available',
            'msg.select_raise': 'Please select a raise amount',
            'msg.error': 'An error occurred',
            'msg.game_paused': 'Game Paused',
            'msg.game_resumed': 'Game Resumed',
            'msg.busted': 'Busted',

            // Settings
            'settings.win_wait': 'Win Wait (sec)',

            // Pot
            'pot.label': 'Total Pot',

            // Winner
            'winner.text': '🎉 {name} Wins!',

            // Misc
            'label.you': 'You',

            // Hand types
            'hand.royal_flush': 'Royal Flush',
            'hand.straight_flush': 'Straight Flush, {card} high',
            'hand.four_kind': 'Four {card}s',
            'hand.full_house': 'Full House, {card1}s full of {card2}s',
            'hand.flush': 'Flush, {card} high',
            'hand.straight': 'Straight, {card} high',
            'hand.three_kind': 'Three {card}s',
            'hand.two_pair': 'Two Pair, {card1}s and {card2}s',
            'hand.one_pair': 'Pair of {card}s',
            'hand.high_card': '{card} high',
            'hand.unknown': 'Unknown hand',

            // Card names
            'card.14': 'Ace',
            'card.13': 'King',
            'card.12': 'Queen',
            'card.11': 'Jack',
            'card.10': 'Ten',
            'card.9': 'Nine',
            'card.8': 'Eight',
            'card.7': 'Seven',
            'card.6': 'Six',
            'card.5': 'Five',
            'card.4': 'Four',
            'card.3': 'Three',
            'card.2': 'Two'
        }
    },

    t(key, params = {}) {
        const lang = this.translations[this.currentLanguage] || this.translations['en'];
        let text = lang[key] || this.translations['en'][key] || key;

        // Replace {param} placeholders
        Object.entries(params).forEach(([k, v]) => {
            text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
        });
        // Replace #{param} placeholders
        Object.entries(params).forEach(([k, v]) => {
            text = text.replace(new RegExp(`#\\{${k}\\}`, 'g'), v);
        });

        return text;
    },

    setLanguage(lang) {
        if (this.translations[lang]) {
            this.currentLanguage = lang;
            this.updatePage();
        }
    },

    updatePage() {
        // Update all elements with data-i18n attribute
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            const text = this.t(key);

            if (el.tagName === 'INPUT' && el.hasAttribute('placeholder')) {
                el.placeholder = text;
            } else {
                el.textContent = text;
            }
        });

        // Update data-i18n-placeholder (for inputs that also have visible text)
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            el.placeholder = this.t(key);
        });
    },

    getPhase(phase) {
        const key = `phase.${phase}`;
        return this.t(key);
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = I18n;
}

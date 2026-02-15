class SoundManager {
    constructor() {
        this.audioContext = null;
        this.sounds = {};
        this.enabled = true;
        this.volume = 0.7;
        this.initialized = false;
    }
    
    async initialize() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
            
            this.createSounds();
            
            return true;
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
            return false;
        }
    }
    
    createSounds() {
        this.sounds = {
            deal: this.createTone(800, 0.1, 'sine'),
            chip: this.createTone(400, 0.08, 'square'),
            fold: this.createTone(200, 0.15, 'sawtooth'),
            check: this.createTone(600, 0.1, 'sine'),
            call: this.createTone(500, 0.12, 'sine'),
            raise: this.createTone(700, 0.15, 'triangle'),
            allIn: this.createTone(1000, 0.2, 'sawtooth'),
            win: this.createWinSound(),
            lose: this.createLoseSound(),
            button: this.createTone(500, 0.05, 'sine'),
            notification: this.createTone(600, 0.1, 'sine')
        };
    }
    
    createTone(frequency, duration, type = 'sine') {
        return () => {
            if (!this.enabled || !this.audioContext) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
            
            gainNode.gain.setValueAtTime(this.volume * 0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        };
    }
    
    createWinSound() {
        return () => {
            if (!this.enabled || !this.audioContext) return;
            
            const frequencies = [523, 659, 784, 1047];
            
            frequencies.forEach((freq, index) => {
                setTimeout(() => {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);
                    
                    oscillator.type = 'sine';
                    oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
                    
                    gainNode.gain.setValueAtTime(this.volume * 0.2, this.audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
                    
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + 0.3);
                }, index * 100);
            });
        };
    }
    
    createLoseSound() {
        return () => {
            if (!this.enabled || !this.audioContext) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.5);
            
            gainNode.gain.setValueAtTime(this.volume * 0.2, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.5);
        };
    }
    
    play(soundName) {
        if (!this.enabled || !this.initialized) return;
        
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        
        const sound = this.sounds[soundName];
        if (sound) {
            try {
                sound();
            } catch (e) {
                console.warn('Error playing sound:', e);
            }
        }
    }
    
    setEnabled(enabled) {
        this.enabled = enabled;
    }
    
    setVolume(volume) {
        this.volume = Helpers.clamp(volume, 0, 1);
    }
    
    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }
}

class FeedbackManager {
    constructor(soundManager) {
        this.sound = soundManager;
        this.hapticEnabled = 'vibrate' in navigator;
    }
    
    onCardDeal() {
        this.sound.play('deal');
        this.haptic(10);
    }
    
    onChipMove() {
        this.sound.play('chip');
        this.haptic(5);
    }
    
    onFold() {
        this.sound.play('fold');
        this.haptic(20);
    }
    
    onCheck() {
        this.sound.play('check');
        this.haptic(10);
    }
    
    onCall() {
        this.sound.play('call');
        this.haptic(15);
    }
    
    onRaise() {
        this.sound.play('raise');
        this.haptic(25);
    }
    
    onAllIn() {
        this.sound.play('allIn');
        this.haptic([20, 50, 20]);
    }
    
    onWin() {
        this.sound.play('win');
        this.haptic([50, 100, 50, 100, 50]);
    }
    
    onLose() {
        this.sound.play('lose');
        this.haptic([100, 50, 100]);
    }
    
    onButtonClick() {
        this.sound.play('button');
        this.haptic(5);
    }
    
    onNotification() {
        this.sound.play('notification');
        this.haptic([10, 30, 10]);
    }
    
    haptic(pattern) {
        if (this.hapticEnabled && navigator.vibrate) {
            try {
                navigator.vibrate(pattern);
            } catch (e) {
                // Vibration not supported or blocked
            }
        }
    }
    
    onAction(action) {
        switch (action) {
            case 'fold':
                this.onFold();
                break;
            case 'check':
                this.onCheck();
                break;
            case 'call':
                this.onCall();
                break;
            case 'raise':
                this.onRaise();
                break;
            case 'all_in':
                this.onAllIn();
                break;
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SoundManager, FeedbackManager };
}

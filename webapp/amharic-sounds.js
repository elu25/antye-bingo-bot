// amharic-sounds.js - Amharic voice announcements for Bingo
// Using Web Speech API for text-to-speech in Amharic

const AMHARIC_VOICES = {
    // Numbers 1-75 in Amharic
    numbers: {
        1: 'አንድ', 2: 'ሁለት', 3: 'ሶስት', 4: 'አራት', 5: 'አምስት',
        6: 'ስድስት', 7: 'ሰባት', 8: 'ስምንት', 9: 'ዘጠኝ', 10: 'አስር',
        11: 'አስራ አንድ', 12: 'አስራ ሁለት', 13: 'አስራ ሶስት', 14: 'አስራ አራት', 15: 'አስራ አምስት',
        16: 'አስራ ስድስት', 17: 'አስራ ሰባት', 18: 'አስራ ስምንት', 19: 'አስራ ዘጠኝ', 20: 'ሃያ',
        21: 'ሃያ አንድ', 22: 'ሃያ ሁለት', 23: 'ሃያ ሶስት', 24: 'ሃያ አራት', 25: 'ሃያ አምስት',
        26: 'ሃያ ስድስት', 27: 'ሃያ ሰባት', 28: 'ሃያ ስምንት', 29: 'ሃያ ዘጠኝ', 30: 'ሰላሳ',
        31: 'ሰላሳ አንድ', 32: 'ሰላሳ ሁለት', 33: 'ሰላሳ ሶስት', 34: 'ሰላሳ አራት', 35: 'ሰላሳ አምስት',
        36: 'ሰላሳ ስድስት', 37: 'ሰላሳ ሰባት', 38: 'ሰላሳ ስምንት', 39: 'ሰላሳ ዘጠኝ', 40: 'አርባ',
        41: 'አርባ አንድ', 42: 'አርባ ሁለት', 43: 'አርባ ሶስት', 44: 'አርባ አራት', 45: 'አርባ አምስት',
        46: 'አርባ ስድስት', 47: 'አርባ ሰባት', 48: 'አርባ ስምንት', 49: 'አርባ ዘጠኝ', 50: 'ሃምሳ',
        51: 'ሃምሳ አንድ', 52: 'ሃምሳ ሁለት', 53: 'ሃምሳ ሶስት', 54: 'ሃምሳ አራት', 55: 'ሃምሳ አምስት',
        56: 'ሃምሳ ስድስት', 57: 'ሃምሳ ሰባት', 58: 'ሃምሳ ስምንት', 59: 'ሃምሳ ዘጠኝ', 60: 'ስድሳ',
        61: 'ስድሳ አንድ', 62: 'ስድሳ ሁለት', 63: 'ስድሳ ሶስት', 64: 'ስድሳ አራት', 65: 'ስድሳ አምስት',
        66: 'ስድሳ ስድስት', 67: 'ስድሳ ሰባት', 68: 'ስድሳ ስምንት', 69: 'ስድሳ ዘጠኝ', 70: 'ሰባ',
        71: 'ሰባ አንድ', 72: 'ሰባ ሁለት', 73: 'ሰባ ሶስት', 74: 'ሰባ አራት', 75: 'ሰባ አምስት'
    },
    
    // Special announcements
    bingo: 'ቢንጎ! አሸንፈሃል!',
    congratulations: 'እንኳን ደስ አለህ!',
    gameStart: 'ጨዋታ ተጀምሯል! መልካም እድል!',
    numberDrawn: 'ቁጥር',
    marked: 'ተወስዷል',
    youWin: 'አሸንፈሃል!',
    credits: 'ክሬዲት',
    draw: 'ይሳሉ',
    goodLuck: 'መልካም እድል!'
};

class AmharicBingoAnnouncer {
    constructor() {
        this.synth = window.speechSynthesis;
        this.voice = null;
        this.initVoice();
    }
    
    initVoice() {
        // Try to find Amharic voice
        const voices = this.synth.getVoices();
        this.voice = voices.find(v => v.lang === 'am-ET' || v.lang.includes('am'));
        
        // Fallback to any voice if Amharic not available
        if (!this.voice && voices.length > 0) {
            this.voice = voices[0];
        }
    }
    
    speak(text, rate = 0.9) {
        if (!this.synth) return;
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = this.voice;
        utterance.lang = 'am-ET';
        utterance.rate = rate;
        utterance.pitch = 1.1;
        utterance.volume = 1;
        
        this.synth.cancel(); // Stop any current speech
        this.synth.speak(utterance);
    }
    
    announceNumber(number) {
        const numberText = AMHARIC_VOICES.numbers[number];
        if (numberText) {
            this.speak(`${AMHARIC_VOICES.numberDrawn} ${numberText} ${AMHARIC_VOICES.draw}`);
        }
    }
    
    announceBingo() {
        this.speak(`${AMHARIC_VOICES.bingo} ${AMHARIC_VOICES.congratulations}`, 1.1);
    }
    
    announceWin(amount) {
        this.speak(`${AMHARIC_VOICES.youWin} ${amount} ${AMHARIC_VOICES.credits}! ${AMHARIC_VOICES.congratulations}`, 1.0);
    }
    
    announceGameStart() {
        this.speak(AMHARIC_VOICES.gameStart, 0.9);
    }
    
    announceGoodLuck() {
        this.speak(AMHARIC_VOICES.goodLuck, 0.8);
    }
    
    // Bingo call phrases in Amharic
    bingoPhrases() {
        const phrases = [
            'ቢንጎ! ድንቅ ነህ!',
            'እንኳን ደስ አለህ! ቢንጎ!',
            'ቢንጎ! ሽልማቱ የአንተ ነው!',
            'አሸናፊ! ቢንጎ ሰራህ!',
            'ቢንጎ! ጥሩ ጨዋታ!'
        ];
        return phrases[Math.floor(Math.random() * phrases.length)];
    }
    
    celebrateBingo() {
        this.speak(this.bingoPhrases(), 1.2);
    }
}

// Export for use in HTML
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AmharicBingoAnnouncer;
}
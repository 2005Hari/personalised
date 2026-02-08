// Generative Audio Engine
// Uses Web Audio API to create ambient pads and swelling chords
// No external files needed, ensuring fast load times

class AudioEngine {
    constructor() {
        this.context = null;
        this.masterGain = null;
        this.isStarted = false;
        
        // Ethereal chord progression (Major 7ths/9ths)
        // Frequencies for: Fmaj7, G6, Am9, Cmaj7
        this.chords = [
            [174.61, 220.00, 261.63, 329.63], // Fmaj7
            [196.00, 246.94, 293.66, 329.63], // G6
            [220.00, 261.63, 329.63, 392.00], // Am9
            [261.63, 329.63, 392.00, 493.88]  // Cmaj7
        ];
        
        this.currentChordIndex = 0;
    }

    async init() {
        if (this.isStarted) return;
        
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.context = new AudioContext();
        
        // Master Gain
        this.masterGain = this.context.createGain();
        this.masterGain.gain.value = 0.3; // Gentle volume
        this.masterGain.connect(this.context.destination);
        
        // Reverb effect (Convolution logic simplified for procedural approach)
        // We'll use a simple Delay network for echo/space instead of loading an impulse response
        this.reverbNode = this.createDelayReverb();
        this.masterGain.connect(this.reverbNode);
        this.reverbNode.connect(this.context.destination);

        this.isStarted = true;
        this.playDrone();
        this.startMelodyLoop();
    }

    createDelayReverb() {
        const delay = this.context.createDelay();
        delay.delayTime.value = 0.5;
        
        const feedback = this.context.createGain();
        feedback.gain.value = 0.4;
        
        const filter = this.context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1000;

        delay.connect(feedback);
        feedback.connect(filter);
        filter.connect(delay);
        
        return delay;
    }

    playDrone() {
        // A low constant hum for texture
        const osc = this.context.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 55.0; // Low A
        
        const gain = this.context.createGain();
        gain.gain.value = 0.1;
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        
        // Modulate slightly
        const lfo = this.context.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.1;
        const lfoGain = this.context.createGain();
        lfoGain.gain.value = 0.05;
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        lfo.start();
    }

    playNextChord() {
        if (!this.context) return;
        
        const frequencies = this.chords[this.currentChordIndex];
        this.currentChordIndex = (this.currentChordIndex + 1) % this.chords.length;

        const now = this.context.currentTime;
        const duration = 6; // Seconds per chord
        
        frequencies.forEach((freq, i) => {
            const osc = this.context.createOscillator();
            osc.type = i % 2 === 0 ? 'sine' : 'triangle'; // Mix waveforms
            osc.frequency.setValueAtTime(freq, now);
            
            const gain = this.context.createGain();
            gain.gain.setValueAtTime(0, now);
            
            // Attack
            gain.gain.linearRampToValueAtTime(0.05, now + 1);
            // Decay
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            const panner = this.context.createStereoPanner();
            panner.pan.value = (Math.random() * 2) - 1;

            osc.connect(gain);
            gain.connect(panner);
            panner.connect(this.masterGain);

            osc.start(now);
            osc.stop(now + duration);
        });
    }

    startMelodyLoop() {
        setInterval(() => {
            this.playNextChord();
        }, 5000);
        this.playNextChord(); // Start immediately
    }

    transitionTo(sceneIndex) {
        // Change intensity based on scene
        if (!this.context) return;
        const now = this.context.currentTime;
        
        if (sceneIndex === 4) {
            // Finale - Swell
             this.masterGain.gain.linearRampToValueAtTime(0.6, now + 2);
        }
    }
}

export default new AudioEngine();

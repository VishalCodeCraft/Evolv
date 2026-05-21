import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AudioSynthService {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private droneEnabled = false;
  private droneOscs: OscillatorNode[] = [];
  private droneLfo: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private tuningOsc1: OscillatorNode | null = null;
  private tuningOsc2: OscillatorNode | null = null;
  private tuningGain: GainNode | null = null;

  constructor() {
    this.initAudioContext();
  }

  private initAudioContext() {
    if (typeof window !== 'undefined' && (window as any).AudioContext || (window as any).webkitAudioContext) {
      const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
  }

  // High-tech microscopic click
  playHover() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2000, t);
    osc.frequency.exponentialRampToValueAtTime(8000, t + 0.02);
    
    filter.type = 'highpass';
    filter.frequency.value = 3000;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.02, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.03);
  }

  // Detuned holographic blip
  playSelect() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    
    // Create two slightly detuned oscillators for a chorused/holographic effect
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc1.type = 'square';
    osc2.type = 'square';
    
    osc1.frequency.setValueAtTime(880, t);
    osc2.frequency.setValueAtTime(885, t); // Slight detune
    
    osc1.frequency.exponentialRampToValueAtTime(1760, t + 0.1);
    osc2.frequency.exponentialRampToValueAtTime(1770, t + 0.1);
    
    filter.type = 'bandpass';
    filter.frequency.value = 1000;
    filter.Q.value = 5;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.04, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.15);
    osc2.stop(t + 0.15);
  }

  // Arpeggiated sweeping success chord
  playSuccess() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const freqs = [523.25, 659.25, 783.99, 1046.50]; // Cmaj7 arpeggio
    const t = this.ctx.currentTime;
    
    freqs.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      const filter = this.ctx!.createBiquadFilter();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + (i * 0.05));
      
      // Filter sweep for a sci-fi "glow" sound
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(100, t + (i * 0.05));
      filter.frequency.exponentialRampToValueAtTime(2000, t + (i * 0.05) + 0.2);
      
      gain.gain.setValueAtTime(0, t + (i * 0.05));
      gain.gain.linearRampToValueAtTime(0.05, t + (i * 0.05) + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i * 0.05) + 0.6);
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx!.destination);
      
      osc.start(t + (i * 0.05));
      osc.stop(t + (i * 0.05) + 0.6);
    });
  }

  // Huge cinematic level up!
  playLevelUp() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    
    // Massive bass sweep
    const bassOsc = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bassOsc.type = 'sawtooth';
    bassOsc.frequency.setValueAtTime(50, t);
    bassOsc.frequency.exponentialRampToValueAtTime(150, t + 0.5);
    bassGain.gain.setValueAtTime(0, t);
    bassGain.gain.linearRampToValueAtTime(0.1, t + 0.2);
    bassGain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    bassOsc.connect(bassGain);
    bassGain.connect(this.ctx.destination);
    bassOsc.start(t);
    bassOsc.stop(t + 1.5);

    // Sparkling high chords
    const freqs = [440.00, 554.37, 659.25, 880.00]; // A major
    freqs.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq * 2, t + 0.2 + (i * 0.1));
      gain.gain.setValueAtTime(0, t + 0.2 + (i * 0.1));
      gain.gain.linearRampToValueAtTime(0.03, t + 0.2 + (i * 0.1) + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2 + (i * 0.1) + 1.0);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(t + 0.2 + (i * 0.1));
      osc.stop(t + 0.2 + (i * 0.1) + 1.0);
    });
  }

  // Heavy distorted low-pass sweep
  playError() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, t);
    osc.frequency.exponentialRampToValueAtTime(20, t + 0.4);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1000, t);
    filter.frequency.exponentialRampToValueAtTime(100, t + 0.4);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.08, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.4);
  }

  toggleAudio() {
    this.enabled = !this.enabled;
    if (this.enabled) this.playSelect();
  }

  isAudioEnabled() {
    return this.enabled;
  }

  playTuningTone(frequency: number, volume: number) {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();

    const t = this.ctx.currentTime;
    
    // Lazy initialize gain node
    if (!this.tuningGain) {
      this.tuningGain = this.ctx.createGain();
      this.tuningGain.connect(this.ctx.destination);
    }
    
    // Set matching volumes (low master output volume scale to avoid ears hurt)
    this.tuningGain.gain.setValueAtTime(volume * 0.05, t);

    // Main carrier frequency
    if (!this.tuningOsc1) {
      this.tuningOsc1 = this.ctx.createOscillator();
      this.tuningOsc1.type = 'sine';
      this.tuningOsc1.connect(this.tuningGain);
      this.tuningOsc1.start(t);
    }
    this.tuningOsc1.frequency.setValueAtTime(frequency, t);

    // Harmonic frequency
    if (!this.tuningOsc2) {
      this.tuningOsc2 = this.ctx.createOscillator();
      this.tuningOsc2.type = 'sine';
      this.tuningOsc2.connect(this.tuningGain);
      this.tuningOsc2.start(t);
    }
    this.tuningOsc2.frequency.setValueAtTime(frequency * 1.5, t);
  }

  stopTuningTone() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    
    if (this.tuningGain) {
      this.tuningGain.gain.cancelScheduledValues(t);
      this.tuningGain.gain.setValueAtTime(this.tuningGain.gain.value, t);
      this.tuningGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    }

    const osc1 = this.tuningOsc1;
    const osc2 = this.tuningOsc2;

    setTimeout(() => {
      try {
        if (osc1) osc1.stop();
        if (osc2) osc2.stop();
      } catch (e) {
        // Suppress
      }
    }, 150);

    this.tuningOsc1 = null;
    this.tuningOsc2 = null;
    this.tuningGain = null;
  }

  // Mechanical/Cyber lock-in sound for installing implants
  playInstallImplant() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    
    // Low mechanical clunk
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(150, t);
    osc1.frequency.exponentialRampToValueAtTime(60, t + 0.15);
    gain1.gain.setValueAtTime(0, t);
    gain1.gain.linearRampToValueAtTime(0.12, t + 0.02);
    gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, t);
    
    osc1.connect(filter);
    filter.connect(gain1);
    gain1.connect(this.ctx.destination);
    
    // High-tech lock-in beep
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1200, t + 0.1);
    osc2.frequency.setValueAtTime(1800, t + 0.18);
    gain2.gain.setValueAtTime(0, t + 0.1);
    gain2.gain.linearRampToValueAtTime(0.06, t + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    
    osc2.connect(this.ctx.destination);
    
    osc1.start(t);
    osc2.start(t + 0.1);
    osc1.stop(t + 0.3);
    osc2.stop(t + 0.4);
  }

  // Hacking terminal keyboard click (cyber click)
  playTerminalClick() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.015);
    
    filter.type = 'bandpass';
    filter.frequency.value = 1200;
    filter.Q.value = 10;
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.03, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.02);
  }

  // Ticking alert warning beep
  playAlertBeep() {
    if (!this.ctx || !this.enabled) return;
    this.resumeCtx();
    
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, t);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.04, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // --- Ambient Procedural Focus Drone Synth ---

  isDroneEnabled() {
    return this.droneEnabled;
  }

  toggleDrone() {
    this.droneEnabled = !this.droneEnabled;
    if (this.droneEnabled) {
      this.startDrone();
    } else {
      this.stopDrone();
    }
  }

  startDrone() {
    if (!this.ctx) return;
    this.resumeCtx();
    this.stopDrone(); // Clear existing nodes if any

    const t = this.ctx.currentTime;
    this.droneGain = this.ctx.createGain();
    // Fade in slowly to prevent pops
    this.droneGain.gain.setValueAtTime(0, t);
    this.droneGain.gain.linearRampToValueAtTime(0.035, t + 2.0);

    this.droneFilter = this.ctx.createBiquadFilter();
    this.droneFilter.type = 'lowpass';
    this.droneFilter.frequency.setValueAtTime(180, t);
    this.droneFilter.Q.setValueAtTime(3.5, t);

    // Osc 1: Deep Triangle
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(65.41, t); // C2
    osc1.detune.setValueAtTime(-6, t);

    // Osc 2: Chorused detuned Triangle
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(65.41, t);
    osc2.detune.setValueAtTime(6, t);

    // Osc 3: Warmer octave Sine
    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(130.81, t); // C3
    const osc3Gain = this.ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.35, t); // Lower volume

    // LFO to modulate filter frequency
    this.droneLfo = this.ctx.createOscillator();
    this.droneLfo.type = 'sine';
    this.droneLfo.frequency.setValueAtTime(0.08, t); // 1 cycle per 12.5 seconds

    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(75, t); // sweep range: filter base frequency +/- 75Hz

    // Connections
    this.droneLfo.connect(lfoGain);
    lfoGain.connect(this.droneFilter.frequency);

    osc1.connect(this.droneFilter);
    osc2.connect(this.droneFilter);
    osc3.connect(osc3Gain);
    osc3Gain.connect(this.droneFilter);

    this.droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.ctx.destination);

    // Start oscillators
    osc1.start(t);
    osc2.start(t);
    osc3.start(t);
    this.droneLfo.start(t);

    this.droneOscs = [osc1, osc2, osc3];
  }

  stopDrone() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    // Fade out drone gain to avoid popping
    if (this.droneGain) {
      const activeGain = this.droneGain;
      activeGain.gain.cancelScheduledValues(t);
      activeGain.gain.setValueAtTime(activeGain.gain.value, t);
      activeGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      
      const oscsToStop = [...this.droneOscs];
      const lfoToStop = this.droneLfo;
      
      setTimeout(() => {
        try {
          oscsToStop.forEach(osc => osc.stop());
          if (lfoToStop) lfoToStop.stop();
          activeGain.disconnect();
        } catch (e) {
          // Ignore if already stopped
        }
      }, 1300);

      this.droneOscs = [];
      this.droneLfo = null;
      this.droneFilter = null;
      this.droneGain = null;
    }
  }

  updateDroneMood(section: string) {
    if (!this.ctx || !this.droneFilter || !this.droneLfo) return;
    const t = this.ctx.currentTime;

    let baseFreq = 180;
    let lfoFreq = 0.08;

    switch (section) {
      case 'core':
        baseFreq = 150;
        lfoFreq = 0.06;
        break;
      case 'protocols':
        baseFreq = 220;
        lfoFreq = 0.09;
        break;
      case 'insights':
        baseFreq = 320;
        lfoFreq = 0.07;
        break;
      case 'matrix':
        baseFreq = 200;
        lfoFreq = 0.08;
        break;
      case 'breach':
        baseFreq = 180;
        lfoFreq = 0.16; // Tighter oscillation for stress/tension
        break;
    }

    // Smoothly transition base frequency and LFO speed
    this.droneFilter.frequency.cancelScheduledValues(t);
    this.droneFilter.frequency.setTargetAtTime(baseFreq, t, 1.5);

    this.droneLfo.frequency.cancelScheduledValues(t);
    this.droneLfo.frequency.setTargetAtTime(lfoFreq, t, 1.5);
  }

  private resumeCtx() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

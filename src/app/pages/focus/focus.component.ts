import { Component, OnDestroy, AfterViewInit, ViewChild, ElementRef, inject, signal, computed } from '@angular/core';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { NgClass, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-focus',
  standalone: true,
  imports: [NgClass, NgIf, NgFor, FormsModule],
  templateUrl: './focus.component.html',
  styleUrl: './focus.component.scss'
})
export class FocusComponent implements OnDestroy, AfterViewInit {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);

  @ViewChild('focusCanvas') focusCanvas!: ElementRef<HTMLCanvasElement>;

  // Custom configuration duration in minutes
  customMinutes = signal<number>(25);
  
  // Timer states
  timeLeft = signal<number>(25 * 60);
  sessionTotalSeconds = signal<number>(25 * 60);
  isRunning = signal<boolean>(false);
  isCompleted = signal<boolean>(false);
  
  // Distraction metrics
  distractions = signal<number>(0);

  // Canvas visual animation loops
  private canvasAnimId: any = null;
  private timerInterval: any = null;
  private particleAngle = 0;

  // Dynamic reward structures
  xpReward = computed(() => Math.round(this.customMinutes() * 12));
  creditsReward = computed(() => Math.round(this.customMinutes() * 8));
  flawlessXpReward = computed(() => Math.round(this.xpReward() * 1.5));
  flawlessCreditsReward = computed(() => Math.round(this.creditsReward() * 1.5));

  // Circular progress calculations
  progressPercent = computed(() => {
    const total = this.sessionTotalSeconds();
    if (total <= 0) return 0;
    return ((total - this.timeLeft()) / total) * 100;
  });

  readonly strokeDasharray = 2 * Math.PI * 90;
  strokeDashoffset = computed(() => {
    const circumference = this.strokeDasharray;
    return circumference - (this.progressPercent() / 100) * circumference;
  });

  // Track current drone mood choice
  currentMood = signal<'core' | 'protocols' | 'breach' | 'insights' | 'matrix'>('core');

  ngAfterViewInit() {
    this.initCanvas();
    this.animateCanvas();
  }

  // Adjust time slider
  onDurationChange(mins: number) {
    if (this.isRunning()) return;
    this.customMinutes.set(mins);
    this.timeLeft.set(mins * 60);
    this.sessionTotalSeconds.set(mins * 60);
    this.isCompleted.set(false);
  }

  setDroneMood(mood: 'core' | 'protocols' | 'breach' | 'insights' | 'matrix') {
    this.audio.playSelect();
    this.currentMood.set(mood);
    this.audio.updateDroneMood(mood);
  }

  toggleTimer() {
    this.audio.playSelect();
    if (this.isRunning()) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  }

  private startTimer() {
    this.isRunning.set(true);
    this.isCompleted.set(false);

    // Auto-enable synthetic background drone to aid focus
    if (!this.audio.isDroneEnabled()) {
      this.audio.toggleDrone();
    }
    this.audio.updateDroneMood(this.currentMood());

    this.timerInterval = setInterval(() => {
      this.timeLeft.update(t => {
        if (t <= 1) {
          this.completeSession();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  private pauseTimer() {
    this.isRunning.set(false);
    this.clearInterval();
    
    // Toggle focus drone OFF when paused to match state
    if (this.audio.isDroneEnabled()) {
      this.audio.toggleDrone();
    }
  }

  resetTimer() {
    this.pauseTimer();
    this.timeLeft.set(this.customMinutes() * 60);
    this.isCompleted.set(false);
    this.distractions.set(0);
    this.audio.playSelect();
  }

  logDistraction() {
    this.audio.playError();
    this.distractions.update(d => d + 1);
  }

  private completeSession() {
    this.clearInterval();
    this.isRunning.set(false);
    this.isCompleted.set(true);

    if (this.audio.isDroneEnabled()) {
      this.audio.toggleDrone();
    }
    
    this.audio.playLevelUp();

    // Reward payout calculations (includes +50% flawless multiplier bonus if zero distractions)
    let finalXp = this.xpReward();
    let finalCredits = this.creditsReward();

    if (this.distractions() === 0) {
      finalXp = Math.round(finalXp * 1.5);
      finalCredits = Math.round(finalCredits * 1.5);
    }

    this.state.completeBreach(finalXp, finalCredits);
    this.state.incrementQuestProgress('focus');
  }

  private clearInterval() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  // --- Canvas visual loop particles ---
  private initCanvas() {
    const canvas = this.focusCanvas?.nativeElement;
    if (!canvas) return;
    canvas.width = 220;
    canvas.height = 220;
  }

  private animateCanvas() {
    const canvas = this.focusCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    const angleIncrement = this.isRunning() ? 0.03 : 0.005;
    this.particleAngle += angleIncrement;

    // Draw rotating cyber-particles
    const particleCount = 18;
    const radius = 70;
    const pct = this.progressPercent() / 100;

    for (let i = 0; i < particleCount; i++) {
      const offsetAngle = (i / particleCount) * Math.PI * 2 + this.particleAngle;
      const dist = radius + Math.sin(offsetAngle * 4 + this.particleAngle) * 5;
      const px = cx + Math.cos(offsetAngle) * dist;
      const py = cy + Math.sin(offsetAngle) * dist;

      // Color starts cyan and transitions to bright hacker green at completion
      ctx.beginPath();
      ctx.arc(px, py, this.isRunning() ? 2.5 : 1.5, 0, Math.PI * 2);
      
      const r = Math.round(0 + pct * 0);
      const g = Math.round(229 + pct * 26); // 229 -> 255
      const b = Math.round(255 - pct * 153); // 255 -> 102
      
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.15 + (i / particleCount) * 0.7})`;
      ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.5)`;
      ctx.shadowBlur = this.isRunning() ? 6 : 2;
      ctx.fill();
    }

    // Dynamic central core rings
    ctx.shadowBlur = 0;
    ctx.strokeStyle = this.isCompleted() ? 'rgba(0, 255, 102, 0.08)' : 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.stroke();

    this.canvasAnimId = requestAnimationFrame(() => this.animateCanvas());
  }

  ngOnDestroy() {
    this.clearInterval();
    if (this.canvasAnimId) {
      cancelAnimationFrame(this.canvasAnimId);
    }
    if (this.isRunning() && this.audio.isDroneEnabled()) {
      this.audio.toggleDrone();
    }
  }
}

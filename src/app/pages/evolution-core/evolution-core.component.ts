import { Component, ElementRef, OnInit, ViewChild, inject, signal, computed } from '@angular/core';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { DecimalPipe, NgClass, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import gsap from 'gsap';

@Component({
  selector: 'app-evolution-core',
  standalone: true,
  imports: [DecimalPipe, FormsModule, NgClass, NgFor],
  templateUrl: './evolution-core.component.html',
  styleUrl: './evolution-core.component.scss'
})
export class EvolutionCoreComponent implements OnInit {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);
  
  @ViewChild('orbCore', { static: true }) orbCore!: ElementRef;
  @ViewChild('orbRing1', { static: true }) orbRing1!: ElementRef;
  @ViewChild('orbRing2', { static: true }) orbRing2!: ElementRef;
  @ViewChild('cardContainer', { static: true }) cardContainer!: ElementRef;

  newGoalTitle = signal('');
  newGoalCategory = signal<'Physical' | 'Mental' | 'Neural'>('Mental');

  // Generate 14 blocks. Active blocks based on current momentum chain (mod 14 for a rolling window feel, or just up to 14)
  momentumBlocks = computed(() => {
    const chain = this.state.momentumChain();
    // To make it look cool, we always show 14 slots.
    // If chain > 14, they are all filled. Otherwise, fill up to 'chain'.
    const filled = Math.min(14, chain);
    const blocks = [];
    for(let i=0; i<14; i++) {
      blocks.push(i < filled);
    }
    return blocks;
  });

  ngOnInit() {
    this.audio.updateDroneMood('core');
    this.initAnimations();
  }

  addGoal() {
    if (this.newGoalTitle().trim()) {
      this.state.addGoal(this.newGoalTitle(), this.newGoalCategory());
      this.newGoalTitle.set('');
      this.audio.playSelect();
    }
  }

  updateGoalProgress(id: string, progress: string) {
    const numericProgress = parseInt(progress, 10);
    this.state.updateGoalProgress(id, numericProgress);
    if (numericProgress === 100) {
      this.audio.playSuccess();
    }
  }

  deleteGoal(id: string) {
    this.state.deleteGoal(id);
    this.audio.playError();
  }

  playHoverSound() {
    this.audio.playHover();
  }

  // --- Inject Compute Interaction ---
  private injectInterval: any;

  startInjecting(goalId: string, currentProgress: number) {
    this.audio.playSelect();
    let simulatedProgress = currentProgress;
    
    // Injects compute faster if user has the Synaptic Accelerator implant
    const intervalMs = this.state.hasImplant('synaptic_accelerator') ? 20 : 50;
    
    this.injectInterval = setInterval(() => {
      simulatedProgress += 1;
      if (simulatedProgress > 100) {
        this.stopInjecting();
        return;
      }
      // Update silently first, then commit to state
      this.state.updateGoalProgress(goalId, simulatedProgress);
      if (simulatedProgress % 5 === 0) {
        this.audio.playHover(); // rapid cyber clicks
      }
    }, intervalMs);
  }

  stopInjecting() {
    if (this.injectInterval) {
      clearInterval(this.injectInterval);
      this.injectInterval = null;
    }
  }

  private initAnimations() {
    // Holographic Orb Animations
    gsap.to(this.orbCore.nativeElement, {
      y: -15,
      scale: 1.05,
      duration: 3,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut"
    });

    gsap.to(this.orbRing1.nativeElement, {
      rotationX: 360,
      rotationY: 180,
      duration: 15,
      repeat: -1,
      ease: "linear"
    });

    gsap.to(this.orbRing2.nativeElement, {
      rotationX: -180,
      rotationY: 360,
      duration: 20,
      repeat: -1,
      ease: "linear"
    });

    // Cards Stagger Entrance
    gsap.from(this.cardContainer.nativeElement.children, {
      y: 30,
      opacity: 0,
      duration: 0.8,
      stagger: 0.15,
      ease: "power3.out",
      delay: 0.2
    });
  }
}

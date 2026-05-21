import { Component, inject, computed, OnInit } from '@angular/core';
import { AudioSynthService } from '../../services/audio-synth.service';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-identity-matrix',
  standalone: true,
  imports: [NgClass],
  templateUrl: './identity-matrix.component.html',
  styleUrl: './identity-matrix.component.scss'
})
export class IdentityMatrixComponent implements OnInit {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService); 

  ngOnInit() {
    this.audio.updateDroneMood('matrix');
  }// Ensure AudioSynthService is injected

  achievements = computed(() => {
    const level = this.state.level();
    const xp = this.state.xp();
    const chain = this.state.momentumChain();
    
    return [
      { 
        id: '1', title: 'First Upload', description: 'Initiated the evolution sequence.', 
        unlocked: true, rarity: 'Common', icon: 'M13 10V3L4 14h7v7l9-11h-7z' 
      },
      { 
        id: '2', title: 'Neural Adept', description: 'Reach Level 2 Synthesis.', 
        unlocked: level >= 2, rarity: 'Rare', icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z' 
      },
      { 
        id: '3', title: 'Cybernetic Enhancer', description: 'Reach Level 5 Synthesis.', 
        unlocked: level >= 5, rarity: 'Epic', icon: 'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z' 
      },
      { 
        id: '4', title: 'Data Hoarder', description: 'Accumulate 5000 total XP.', 
        unlocked: xp >= 5000, rarity: 'Epic', icon: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4' 
      },
      { 
        id: '5', title: 'Consistency Node', description: 'Maintain a 7-day Momentum Chain.', 
        unlocked: chain >= 7, rarity: 'Rare', icon: 'M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101' 
      },
      { 
        id: '6', title: 'Singularity', description: 'Maintain a 30-day Momentum Chain.', 
        unlocked: chain >= 30, rarity: 'Legendary', icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' 
      },
    ];
  });

  categoryFocus = computed(() => {
    const goals = this.state.smartGoals();
    let physical = 0, mental = 0, neural = 0;
    
    // Calculate total progress points per category
    goals.forEach(g => {
      if (g.category === 'Physical') physical += g.progress;
      if (g.category === 'Mental') mental += g.progress;
      if (g.category === 'Neural') neural += g.progress;
    });
    
    const total = physical + mental + neural;
    if (total === 0) return { physical: 0, mental: 0, neural: 0 };
    
    return {
      physical: Math.round((physical / total) * 100),
      mental: Math.round((mental / total) * 100),
      neural: Math.round((neural / total) * 100)
    };
  });

  playHoverSound(unlocked: boolean) {
    if (unlocked) {
      this.audio.playHover();
    }
  }
}

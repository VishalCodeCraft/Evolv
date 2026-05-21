import { Component, ElementRef, inject, QueryList, ViewChildren, signal, OnInit } from '@angular/core';
import { EvolutionStateService, Protocol } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import gsap from 'gsap';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-daily-protocols',
  standalone: true,
  imports: [NgClass, FormsModule],
  templateUrl: './daily-protocols.component.html',
  styleUrl: './daily-protocols.component.scss'
})
export class DailyProtocolsComponent implements OnInit {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);
  
  @ViewChildren('protocolCard') protocolCards!: QueryList<ElementRef>;

  ngOnInit() {
    this.audio.updateDroneMood('protocols');
  }

  newProtocolTitle = signal('');
  newProtocolXp = signal(50);
  newProtocolCategory = signal<'Physical' | 'Mental' | 'Neural'>('Neural');

  addProtocol() {
    if (this.newProtocolTitle().trim()) {
      this.state.addProtocol(this.newProtocolTitle(), this.newProtocolXp(), this.newProtocolCategory());
      this.newProtocolTitle.set('');
      this.audio.playSelect();
    }
  }

  deleteProtocol(id: string, event: Event) {
    event.stopPropagation();
    this.state.deleteProtocol(id);
    this.audio.playError();
  }

  playHoverSound() {
    this.audio.playHover();
  }

  completeProtocol(protocol: Protocol, index: number) {
    if (protocol.completed) return;
    
    this.audio.playSuccess();
    
    const card = this.protocolCards.toArray()[index].nativeElement;

    // Cinematic completion animation
    const tl = gsap.timeline({
      onComplete: () => {
        this.state.completeProtocol(protocol.id);
      }
    });

    // 1. Initial flash & scale
    tl.to(card, {
      scale: 1.02,
      boxShadow: "0 0 30px rgba(0, 229, 255, 0.8), inset 0 0 20px rgba(0, 229, 255, 0.5)",
      borderColor: "rgba(0, 229, 255, 0.8)",
      duration: 0.2,
      ease: "power2.out"
    })
    // 2. Dissolve to completed state
    .to(card, {
      scale: 1,
      boxShadow: "0 0 10px rgba(139, 92, 246, 0.2), inset 0 0 5px rgba(139, 92, 246, 0.1)",
      borderColor: "rgba(139, 92, 246, 0.3)",
      opacity: 0.7,
      duration: 0.4,
      ease: "power2.inOut"
    });
  }
}

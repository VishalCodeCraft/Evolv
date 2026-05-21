import { Component, inject, signal } from '@angular/core';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { NgClass, NgFor, NgIf } from '@angular/common';
import gsap from 'gsap';

interface ImplantItem {
  id: string;
  name: string;
  slot: 'Neural' | 'Ocular' | 'Cardio' | 'Motor';
  cost: number;
  description: string;
  perkText: string;
  icon: string;
}

@Component({
  selector: 'app-augmentation-bay',
  standalone: true,
  imports: [NgClass, NgFor, NgIf],
  templateUrl: './augmentation-bay.component.html',
  styleUrl: './augmentation-bay.component.scss'
})
export class AugmentationBayComponent {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);

  selectedSlot = signal<'All' | 'Neural' | 'Ocular' | 'Cardio' | 'Motor'>('All');
  installationSuccess = signal<string | null>(null);

  implantsList: ImplantItem[] = [
    {
      id: 'cortex_link',
      name: 'Prefrontal Cortex Link',
      slot: 'Neural',
      cost: 400,
      description: 'Establishes direct neural interface for accelerated reading and mental assimilation.',
      perkText: '+25% Mental Protocol XP and Credits',
      icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z'
    },
    {
      id: 'synaptic_accelerator',
      name: 'Synaptic Accelerator',
      slot: 'Neural',
      cost: 500,
      description: 'Increases neurological transmission speed to optimize critical focus and processing rates.',
      perkText: '2.5x faster Hold-to-Inject progress speed',
      icon: 'M13 10V3L4 14h7v7l9-11h-7z'
    },
    {
      id: 'threat_detector',
      name: 'Threat Detector Optic',
      slot: 'Ocular',
      cost: 350,
      description: 'Advanced ocular overlay that maps structural anomalies and security matrices in real-time.',
      perkText: '+10 seconds in Subnet Breach Protocol',
      icon: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'
    },
    {
      id: 'nanite_matrix',
      name: 'Nanite Infusion Matrix',
      slot: 'Cardio',
      cost: 600,
      description: 'Releases microscopic bio-drones into the blood stream, maximizing cognitive and somatic recovery.',
      perkText: '+15% XP & Credits from all sources',
      icon: 'M4.828 21h14.343a2 2 0 001.414-3.414l-7.172-7.172a2 2 0 00-2.828 0L3.414 17.586A2 2 0 004.828 21z M12 3v4M8 5h8'
    },
    {
      id: 'myo_fibers',
      name: 'Myoelectric Muscle Fibers',
      slot: 'Motor',
      cost: 400,
      description: 'Synthetic muscle fiber meshes that amplify biomechanical contractions and reduce oxygen consumption.',
      perkText: '+25% Physical Protocol XP and Credits',
      icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10'
    }
  ];

  filteredImplants = () => {
    const slot = this.selectedSlot();
    if (slot === 'All') return this.implantsList;
    return this.implantsList.filter(item => item.slot === slot);
  };

  install(implant: ImplantItem) {
    if (this.state.credits() < implant.cost) {
      this.audio.playError();
      return;
    }
    
    if (this.state.hasImplant(implant.id)) {
      return;
    }

    const success = this.state.installImplant(implant.id, implant.cost);
    if (success) {
      this.audio.playInstallImplant();
      this.installationSuccess.set(implant.name);
      
      // Animate blueprint flash
      gsap.fromTo('.blueprint-chassis', 
        { filter: 'drop-shadow(0 0 10px rgba(0, 229, 255, 0.4))' },
        { filter: 'drop-shadow(0 0 40px rgba(139, 92, 246, 0.9))', duration: 0.3, yoyo: true, repeat: 3 }
      );

      setTimeout(() => {
        this.installationSuccess.set(null);
      }, 3000);
    }
  }

  playHoverSound() {
    this.audio.playHover();
  }

  getOverclockState(implantId: string): 'normal' | 'overclock' | 'underclock' {
    return this.state.overclockStates()[implantId] || 'normal';
  }

  setOverclock(implantId: string, mode: 'normal' | 'overclock' | 'underclock') {
    this.audio.playSelect();
    this.state.setOverclockState(implantId, mode);
  }
}

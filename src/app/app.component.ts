import { Component, effect, inject, signal, ViewChild, ElementRef, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { NgxParticlesModule } from "@tsparticles/angular";
import { Engine } from "@tsparticles/engine";
import { loadSlim } from "@tsparticles/slim";
import { EvolutionStateService } from './services/evolution-state.service';
import { AudioSynthService } from './services/audio-synth.service';
import { TerminalConsoleComponent } from './components/terminal-console/terminal-console.component';
import gsap from 'gsap';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, NgxParticlesModule, TerminalConsoleComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);
  
  @ViewChild('levelUpOverlay') levelUpOverlay!: ElementRef;
  @ViewChild('levelText') levelText!: ElementRef;

  id = "tsparticles";
  showOverlay = signal(false);
  currentLevelForDisplay = signal(1);

  constructor() {
    let initialLoad = true;
    
    // Level Up Watcher
    effect(() => {
      const level = this.state.level();
      
      if (initialLoad) {
        initialLoad = false;
        untracked(() => this.currentLevelForDisplay.set(level));
        return;
      }

      if (level > untracked(() => this.currentLevelForDisplay())) {
        untracked(() => {
          this.currentLevelForDisplay.set(level);
          this.triggerLevelUpSequence(level);
        });
      }
    }, { allowSignalWrites: true });
  }

  triggerLevelUpSequence(newLevel: number) {
    this.showOverlay.set(true);
    this.audio.playLevelUp();

    setTimeout(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          this.showOverlay.set(false);
        }
      });

      // Massive glitchy entrance
      tl.fromTo(this.levelUpOverlay.nativeElement, 
        { opacity: 0, backdropFilter: "blur(0px)" },
        { opacity: 1, backdropFilter: "blur(20px)", duration: 0.5, ease: "power2.out" }
      )
      .fromTo(this.levelText.nativeElement,
        { scale: 0.5, opacity: 0, rotationX: 90 },
        { scale: 1.2, opacity: 1, rotationX: 0, duration: 0.8, ease: "elastic.out(1, 0.3)" },
        "-=0.3"
      )
      // Screen shake effect
      .to(this.levelText.nativeElement, {
        x: () => Math.random() * 20 - 10,
        y: () => Math.random() * 20 - 10,
        duration: 0.05,
        repeat: 10,
        yoyo: true
      })
      .to(this.levelText.nativeElement, { x: 0, y: 0, scale: 1, duration: 0.2 })
      // Fade out
      .to(this.levelUpOverlay.nativeElement, { opacity: 0, duration: 1, delay: 1, ease: "power2.inOut" });
    }, 0);
  }

  particlesOptions = {
    background: { color: { value: "#050816" } },
    fpsLimit: 120,
    interactivity: {
      events: { onHover: { enable: true, mode: "repulse" } },
      modes: { repulse: { distance: 100, duration: 0.4 } },
    },
    particles: {
      color: { value: "#00E5FF" },
      links: { color: "#8B5CF6", distance: 150, enable: true, opacity: 0.2, width: 1 },
      move: { direction: "none" as const, enable: true, speed: 1 },
      number: { density: { enable: true, area: 800 }, value: 40 },
      opacity: { value: 0.3 },
      shape: { type: "circle" },
      size: { value: { min: 1, max: 3 } },
    },
    detectRetina: true,
  };

  async particlesInit(engine: any): Promise<void> {
    await loadSlim(engine);
  }
}

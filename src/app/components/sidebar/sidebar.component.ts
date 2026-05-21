import { Component, inject, OnInit, OnDestroy, AfterViewInit, ViewChild, ElementRef, HostListener, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgClass } from '@angular/common';
import { AudioSynthService } from '../../services/audio-synth.service';
import { EvolutionStateService } from '../../services/evolution-state.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgClass],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit, OnDestroy, AfterViewInit {
  audio = inject(AudioSynthService);
  state = inject(EvolutionStateService);

  @ViewChild('eegCanvas') eegCanvas!: ElementRef<HTMLCanvasElement>;
  
  focusIntensity = 0.2;
  focusFrequency = signal(8.0);
  private animationFrameId: any;
  private frameCount = 0;
  
  navItems = [
    { label: 'Evolution Core', path: '/core', icon: 'M13 10V3L4 14h7v7l9-11h-7z' },
    { label: 'Daily Protocols', path: '/protocols', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
    { label: 'Focus Chamber', path: '/focus', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label: 'Cipher Breaker', path: '/games', icon: 'M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 11 19.5 11s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z' },
    { label: 'Subnet Breach', path: '/breach', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
    { label: 'Augmentation Bay', path: '/augmentations', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM12 12a3 3 0 100-6 3 3 0 000 6z' },
    { label: 'Neural Insights', path: '/insights', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
    { label: 'Identity Matrix', path: '/matrix', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' }
  ];

  @HostListener('window:mousemove')
  @HostListener('window:click')
  @HostListener('window:keydown')
  triggerActivity() {
    this.focusIntensity = Math.min(1.0, this.focusIntensity + 0.08);
  }

  ngOnInit() {
    // Component init
  }

  ngAfterViewInit() {
    this.initCanvas();
    this.animateWave();
  }

  ngOnDestroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private initCanvas() {
    const canvas = this.eegCanvas.nativeElement;
    canvas.width = canvas.parentElement?.clientWidth || 200;
    canvas.height = 40;
  }

  private animateWave() {
    const canvas = this.eegCanvas?.nativeElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Decay focus intensity slowly down to 0.15 resting limit
    this.focusIntensity = Math.max(0.15, this.focusIntensity - 0.005);
    
    // Smoothly update frequency stats
    this.frameCount++;
    if (this.frameCount % 10 === 0) {
      this.focusFrequency.set(8.0 + this.focusIntensity * 12.0);
    }

    const width = canvas.width;
    const height = canvas.height;
    
    // Clear
    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, width, height);

    // Draw grid background
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 15) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Draw the neural focus wave
    ctx.beginPath();
    ctx.lineWidth = 1.5;
    
    // Create gradient stroke
    const grad = ctx.createLinearGradient(0, 0, width, 0);
    if (this.focusIntensity > 0.6) {
      grad.addColorStop(0, '#00E5FF'); // Cyan
      grad.addColorStop(0.5, '#EC4899'); // Pulse Pink
      grad.addColorStop(1, '#8B5CF6'); // Purple
      ctx.shadowColor = '#00E5FF';
      ctx.shadowBlur = 4;
    } else {
      grad.addColorStop(0, '#8B5CF6');
      grad.addColorStop(1, '#00E5FF');
      ctx.shadowBlur = 0;
    }
    ctx.strokeStyle = grad;

    // Wave parameters based on focus intensity
    const frequency = 0.04 + this.focusIntensity * 0.05;
    const amplitude = 3 + this.focusIntensity * 11;
    const speed = Date.now() * (0.005 + this.focusIntensity * 0.015);

    for (let x = 0; x < width; x++) {
      const y = height / 2 + Math.sin(x * frequency + speed) * amplitude + 
                Math.cos(x * 0.01 - speed * 0.5) * (amplitude * 0.3);
      if (x === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    this.animationFrameId = requestAnimationFrame(() => this.animateWave());
  }
}

import { Component, OnInit, OnDestroy, inject, signal, computed, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';
import gsap from 'gsap';

interface GridCell {
  value: string;
  selected: boolean;
  row: number;
  col: number;
}

interface TargetSequence {
  name: string;
  sequence: string[];
  solved: boolean;
  rewardXp: number;
  rewardCredits: number;
}

@Component({
  selector: 'app-breach-protocol',
  standalone: true,
  imports: [NgClass, NgFor, NgIf, FormsModule],
  templateUrl: './breach-protocol.component.html',
  styleUrl: './breach-protocol.component.scss'
})
export class BreachProtocolComponent implements OnInit, OnDestroy, AfterViewInit {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);
  Math = Math;

  @ViewChild('tuningCanvas') tuningCanvas!: ElementRef<HTMLCanvasElement>;

  // Tab mode
  puzzleMode = signal<'grid' | 'harmonizer'>('grid');

  // Constants
  private readonly TOKENS = ['7A', '1C', '55', 'BD', 'E9'];
  gridSize = 5;
  
  // Game states (Subnet Hacking)
  gameState = signal<'ready' | 'playing' | 'success' | 'failed'>('ready');
  grid = signal<GridCell[][]>([]);
  targets = signal<TargetSequence[]>([]);
  buffer = signal<string[]>([]);
  bufferMaxSize = 5;
  
  currentDirection = signal<'row' | 'col'>('row');
  activeIndex = signal<number>(0);
  timeLeft = signal<number>(30);
  private timerInterval: any = null;

  // Harmonizer parameters (Target wave)
  targetFreq1 = 4;
  targetAmp1 = 0.6;
  targetFreq2 = 10;
  targetAmp2 = 0.3;
  targetPhase = Math.PI / 4;

  // Harmonizer parameters (Player wave sliders)
  playerFreq1 = signal(2);
  playerAmp1 = signal(0.4);
  playerFreq2 = signal(6);
  playerAmp2 = signal(0.1);
  playerPhase = signal(0);

  // Puzzle match success state
  harmonizerSolved = signal(false);
  harmonizerSuccessFlashed = signal(false);

  private harmonizerAnimId: any;

  // Compute composite wave match percent
  matchPercent = computed(() => {
    let sumDiff = 0;
    const steps = 100;
    const f1_t = this.targetFreq1;
    const a1_t = this.targetAmp1;
    const f2_t = this.targetFreq2;
    const a2_t = this.targetAmp2;
    const p_t = this.targetPhase;

    const f1_p = this.playerFreq1();
    const a1_p = this.playerAmp1();
    const f2_p = this.playerFreq2();
    const a2_p = this.playerAmp2();
    const p_p = this.playerPhase();

    for (let i = 0; i < steps; i++) {
      const x = (i / steps) * Math.PI * 2;
      const yTarget = a1_t * Math.sin(f1_t * x + p_t) + a2_t * Math.sin(f2_t * x);
      const yPlayer = a1_p * Math.sin(f1_p * x + p_p) + a2_p * Math.sin(f2_p * x);
      sumDiff += Math.abs(yTarget - yPlayer);
    }

    const avgDiff = sumDiff / steps;
    // Normalize difference metric: maximum diff is roughly 2.0 (since amp limits are 1.0)
    const match = Math.max(0, 100 - (avgDiff * 80));
    return Math.round(match);
  });

  ngOnInit() {
    this.audio.updateDroneMood('breach');
    this.resetGame();
  }

  ngAfterViewInit() {
    if (this.puzzleMode() === 'harmonizer') {
      this.initHarmonizerLoop();
    }
  }

  ngOnDestroy() {
    this.clearInterval();
    this.audio.stopTuningTone();
    this.audio.updateDroneMood('core');
    if (this.harmonizerAnimId) {
      cancelAnimationFrame(this.harmonizerAnimId);
    }
  }

  switchMode(mode: 'grid' | 'harmonizer') {
    this.puzzleMode.set(mode);
    this.audio.playSelect();
    
    if (mode === 'harmonizer') {
      setTimeout(() => {
        this.initHarmonizerTarget();
        this.initHarmonizerLoop();
      }, 50);
    } else {
      if (this.harmonizerAnimId) {
        cancelAnimationFrame(this.harmonizerAnimId);
      }
      this.audio.stopTuningTone();
    }
  }

  // --- Subnet Hacking (Breach Protocol) ---

  resetGame() {
    this.clearInterval();
    this.gameState.set('ready');
    this.buffer.set([]);
    this.currentDirection.set('row');
    this.activeIndex.set(0);
    
    const lvl = this.state.level();
    
    // Scale Grid & Buffer size based on level
    if (lvl === 1) {
      this.gridSize = 4;
      this.bufferMaxSize = 4;
      this.timeLeft.set(45);
    } else if (lvl >= 2 && lvl <= 4) {
      this.gridSize = 5;
      this.bufferMaxSize = 5;
      this.timeLeft.set(35);
    } else {
      this.gridSize = 6;
      this.bufferMaxSize = 5;
      this.timeLeft.set(25);
    }

    // Add time boost if they have the Threat Detector implant
    if (this.state.hasImplant('threat_detector')) {
      const mode = this.state.overclockStates()['threat_detector'] || 'normal';
      let boost = 10;
      if (mode === 'overclock') boost = 15;
      if (mode === 'underclock') boost = 5;
      this.timeLeft.update(t => t + boost);
    }
    
    // Apply overclocking time penalty (deductions from other overclocks)
    this.timeLeft.update(t => Math.max(5, t - this.state.breachTimerPenalty()));
    
    this.generatePuzzle();
  }

  startGame() {
    this.gameState.set('playing');
    this.audio.playSelect();
    this.startTimer();
  }

  private generatePuzzle() {
    // 1. Generate random grid
    const tempGrid: GridCell[][] = [];
    for (let r = 0; r < this.gridSize; r++) {
      const rowCells: GridCell[] = [];
      for (let c = 0; c < this.gridSize; c++) {
        const randToken = this.TOKENS[Math.floor(Math.random() * this.TOKENS.length)];
        rowCells.push({
          value: randToken,
          selected: false,
          row: r,
          col: c
        });
      }
      tempGrid.push(rowCells);
    }
    
    // 2. Generate solvable path sequence
    const path: string[] = [];
    let curRow = 0;
    let curCol = 0;
    let direction: 'row' | 'col' = 'row';

    // Walk grid to build sequence path
    const visited = new Set<string>();
    for (let step = 0; step < 7; step++) {
      if (direction === 'row') {
        let nextCol = Math.floor(Math.random() * this.gridSize);
        let attempts = 0;
        while (visited.has(`0,${nextCol}`) && attempts < 10) {
          nextCol = Math.floor(Math.random() * this.gridSize);
          attempts++;
        }
        curCol = nextCol;
        path.push(tempGrid[curRow][curCol].value);
        visited.add(`${curRow},${curCol}`);
        direction = 'col';
      } else {
        let nextRow = Math.floor(Math.random() * this.gridSize);
        let attempts = 0;
        while (visited.has(`${nextRow},${curCol}`) && attempts < 10) {
          nextRow = Math.floor(Math.random() * this.gridSize);
          attempts++;
        }
        curRow = nextRow;
        path.push(tempGrid[curRow][curCol].value);
        visited.add(`${curRow},${curCol}`);
        direction = 'row';
      }
    }

    // Determine target count & sequences from Level
    const lvl = this.state.level();
    const targetsList: TargetSequence[] = [];

    if (lvl === 1) {
      // 1 sequence, length 2
      targetsList.push({
        name: 'FIREWALL DECODE ALPHA',
        sequence: path.slice(1, 3),
        solved: false,
        rewardXp: 100,
        rewardCredits: 80
      });
    } else if (lvl >= 2 && lvl <= 4) {
      // 2 overlapping sequences, length 3
      targetsList.push({
        name: 'FIREWALL DECODE ALPHA',
        sequence: path.slice(0, 3),
        solved: false,
        rewardXp: 150,
        rewardCredits: 100
      });
      targetsList.push({
        name: 'ROUTER OVERRIDE BETA',
        sequence: path.slice(2, 5),
        solved: false,
        rewardXp: 200,
        rewardCredits: 120
      });
    } else {
      // 3 overlapping sequences, length 3-4
      targetsList.push({
        name: 'MAIN CORE ACCESS ALPHA',
        sequence: path.slice(0, 3),
        solved: false,
        rewardXp: 250,
        rewardCredits: 150
      });
      targetsList.push({
        name: 'PROXY INTRUSION BETA',
        sequence: path.slice(2, 5),
        solved: false,
        rewardXp: 300,
        rewardCredits: 200
      });
      targetsList.push({
        name: 'DATA EXTRACTION GAMMA',
        sequence: path.slice(3, 7),
        solved: false,
        rewardXp: 400,
        rewardCredits: 250
      });
    }

    this.grid.set(tempGrid);
    this.targets.set(targetsList);
  }

  selectCell(cell: GridCell) {
    if (this.gameState() !== 'playing') return;
    
    const isActiveRow = this.currentDirection() === 'row' && cell.row === this.activeIndex();
    const isActiveCol = this.currentDirection() === 'col' && cell.col === this.activeIndex();
    
    if ((isActiveRow || isActiveCol) && !cell.selected) {
      this.audio.playTerminalClick();
      
      this.grid.update(g => {
        g[cell.row][cell.col].selected = true;
        return [...g];
      });

      const currentBuffer = [...this.buffer(), cell.value];
      this.buffer.set(currentBuffer);

      // Verify and update solved sequences
      this.updateSequenceMatches(currentBuffer);

      // Succeed if ALL target sequences solved
      const allSolved = this.targets().every(t => t.solved);
      if (allSolved) {
        this.handleSuccess();
        return;
      }

      // Check if buffer is full -> Fail if we haven't solved everything
      if (currentBuffer.length >= this.bufferMaxSize) {
        // If they solved at least one sequence, give partial success, otherwise failure
        const anySolved = this.targets().some(t => t.solved);
        if (anySolved) {
          this.handleSuccess();
        } else {
          this.handleFailure();
        }
        return;
      }

      // Alternate rows
      if (this.currentDirection() === 'row') {
        this.currentDirection.set('col');
        this.activeIndex.set(cell.col);
      } else {
        this.currentDirection.set('row');
        this.activeIndex.set(cell.row);
      }
    }
  }

  private updateSequenceMatches(buf: string[]) {
    this.targets.update(tList => {
      return tList.map(t => {
        if (t.solved) return t;

        // Check matching sequence sub-slice
        let matched = false;
        const target = t.sequence;
        for (let i = 0; i <= buf.length - target.length; i++) {
          let match = true;
          for (let j = 0; j < target.length; j++) {
            if (buf[i + j] !== target[j]) {
              match = false;
              break;
            }
          }
          if (match) {
            matched = true;
            break;
          }
        }
        if (matched) {
          // Play mini chime
          this.audio.playSuccess();
          return { ...t, solved: true };
        }
        return t;
      });
    });
  }

  private startTimer() {
    this.clearInterval();
    this.timerInterval = setInterval(() => {
      this.timeLeft.update(t => {
        const nextVal = t - 1;
        if (nextVal <= 0) {
          // Time out - Check if they solved at least one target
          const anySolved = this.targets().some(tSeq => tSeq.solved);
          if (anySolved) {
            this.handleSuccess();
          } else {
            this.handleFailure();
          }
          return 0;
        }
        if (nextVal < 10) {
          this.audio.playAlertBeep();
        }
        return nextVal;
      });
    }, 1000);
  }

  private clearInterval() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private handleSuccess() {
    this.clearInterval();
    this.gameState.set('success');
    
    // Sum solved target rewards
    let totalXp = 0;
    let totalCredits = 0;
    this.targets().forEach(t => {
      if (t.solved) {
        totalXp += t.rewardXp;
        totalCredits += t.rewardCredits;
      }
    });

    this.state.completeBreach(totalXp, totalCredits);
    this.audio.playSuccess();
    
    setTimeout(() => {
      gsap.from('.success-node', {
        scale: 0.8,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        ease: 'back.out(1.7)'
      });
    }, 50);
  }

  private handleFailure() {
    this.clearInterval();
    this.gameState.set('failed');
    this.audio.playError();
    
    setTimeout(() => {
      gsap.from('.fail-node', {
        y: 20,
        opacity: 0,
        duration: 0.5,
        ease: 'power3.out'
      });
    }, 50);
  }

  isCellHighlightable(r: number, c: number): boolean {
    if (this.gameState() !== 'playing') return false;
    const isRowMatch = this.currentDirection() === 'row' && r === this.activeIndex();
    const isColMatch = this.currentDirection() === 'col' && c === this.activeIndex();
    return isRowMatch || isColMatch;
  }

  // --- Neural Harmonizer Puzzle ---

  private initHarmonizerTarget() {
    const lvl = this.state.level();

    // Random target waves
    this.targetFreq1 = 3 + Math.floor(Math.random() * 3); // Carrier
    this.targetAmp1 = 0.4 + Math.random() * 0.4;
    
    // Add second harmonic depending on level
    if (lvl >= 3) {
      this.targetFreq2 = 8 + Math.floor(Math.random() * 6);
      this.targetAmp2 = 0.1 + Math.random() * 0.3;
    } else {
      // Level 1-2 does not use harmonic frequency matching
      this.targetFreq2 = 0;
      this.targetAmp2 = 0;
    }

    if (lvl >= 5) {
      this.targetPhase = (Math.floor(Math.random() * 4) * Math.PI) / 4;
    } else {
      this.targetPhase = 0;
    }

    // Initialize player offsets
    this.playerFreq1.set(1);
    this.playerAmp1.set(0.2);
    this.playerFreq2.set(1);
    this.playerAmp2.set(0.1);
    this.playerPhase.set(0);

    this.harmonizerSolved.set(false);
    this.harmonizerSuccessFlashed.set(false);
  }

  private initHarmonizerLoop() {
    if (this.harmonizerAnimId) {
      cancelAnimationFrame(this.harmonizerAnimId);
    }
    this.animateHarmonizer();
  }

  onSliderChange() {
    if (this.harmonizerSolved()) return;
    
    // Update live pitch tone sweeps
    const freq = this.playerFreq1() * 70 + this.playerFreq2() * 30;
    const volume = this.playerAmp1() * 0.7 + this.playerAmp2() * 0.3;
    this.audio.playTuningTone(freq, volume);

    // If match percentage reaches 95%+, solve!
    if (this.matchPercent() >= 95) {
      this.harmonizerSolved.set(true);
      this.audio.stopTuningTone();
      this.audio.playSuccess();
    }
  }

  commitSynapticLink() {
    if (!this.harmonizerSolved() || this.harmonizerSuccessFlashed()) return;
    
    this.harmonizerSuccessFlashed.set(true);
    this.audio.playInstallImplant();

    // Rewards
    const lvl = this.state.level();
    const xp = lvl >= 5 ? 400 : (lvl >= 3 ? 250 : 150);
    const credits = lvl >= 5 ? 300 : (lvl >= 3 ? 180 : 100);

    this.state.completeBreach(xp, credits);

    // Dynamic success modal animation
    setTimeout(() => {
      gsap.from('.harmonizer-success-box', {
        scale: 0.7,
        opacity: 0,
        duration: 0.6,
        ease: 'elastic.out(1, 0.3)'
      });
    }, 50);
  }

  private animateHarmonizer() {
    const canvas = this.tuningCanvas?.nativeElement;
    if (!canvas) {
      this.harmonizerAnimId = requestAnimationFrame(() => this.animateHarmonizer());
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width = canvas.parentElement?.clientWidth || 500;
    const height = canvas.height = 180;

    // Clear
    ctx.fillStyle = '#050816';
    ctx.fillRect(0, 0, width, height);

    // Draw Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 25) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const steps = width;
    
    // Draw Target Composite Wave (Neon Amber dashed)
    ctx.beginPath();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = '#F59E0B';
    ctx.setLineDash([6, 4]);

    for (let x = 0; x < steps; x++) {
      const theta = (x / steps) * Math.PI * 2;
      const yVal = this.targetAmp1 * Math.sin(this.targetFreq1 * theta + this.targetPhase) + 
                   this.targetAmp2 * Math.sin(this.targetFreq2 * theta);
      // Map to canvas coordinate space
      const canvasY = height / 2 - (yVal * (height * 0.35));
      if (x === 0) {
        ctx.moveTo(x, canvasY);
      } else {
        ctx.lineTo(x, canvasY);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash

    // Draw Player Composite Wave (Neon Cyan)
    ctx.beginPath();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = this.harmonizerSolved() ? '#00FF66' : '#00E5FF';
    ctx.shadowColor = this.harmonizerSolved() ? '#00FF66' : '#00E5FF';
    ctx.shadowBlur = 8;

    const f1_p = this.playerFreq1();
    const a1_p = this.playerAmp1();
    const f2_p = this.playerFreq2();
    const a2_p = this.playerAmp2();
    const p_p = this.playerPhase();

    for (let x = 0; x < steps; x++) {
      const theta = (x / steps) * Math.PI * 2;
      const yVal = a1_p * Math.sin(f1_p * theta + p_p) + 
                   a2_p * Math.sin(f2_p * theta);
      const canvasY = height / 2 - (yVal * (height * 0.35));
      if (x === 0) {
        ctx.moveTo(x, canvasY);
      } else {
        ctx.lineTo(x, canvasY);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0; // Reset shadow

    this.harmonizerAnimId = requestAnimationFrame(() => this.animateHarmonizer());
  }
}

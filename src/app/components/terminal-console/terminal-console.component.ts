import { Component, OnInit, OnDestroy, inject, signal, ElementRef, ViewChild, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { NgClass, NgFor, NgIf } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface TerminalLine {
  text: string;
  type: 'input' | 'output' | 'error' | 'success' | 'system';
}

@Component({
  selector: 'app-terminal-console',
  standalone: true,
  imports: [NgClass, NgFor, NgIf, FormsModule],
  templateUrl: './terminal-console.component.html',
  styleUrl: './terminal-console.component.scss'
})
export class TerminalConsoleComponent implements OnInit, OnDestroy {
  router = inject(Router);
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);

  @ViewChild('terminalInput') terminalInput!: ElementRef<HTMLInputElement>;
  @ViewChild('historyContainer') historyContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('matrixCanvas') matrixCanvas!: ElementRef<HTMLCanvasElement>;

  private matrixAnimationFrameId: any;
  private matrixDrops: number[] = [];

  isOpen = signal(false);
  commandValue = signal('');
  
  history = signal<TerminalLine[]>([
    { text: 'EVOLV CYBERDECK TERMINAL [SHELL v1.0.4]', type: 'system' },
    { text: 'Establishing secure link to local core...', type: 'system' },
    { text: 'System status: OK. Multipliers fully synchronized.', type: 'system' },
    { text: "Type 'help' or '?' for command directory. Press [ ` ] backtick key to close.", type: 'system' }
  ]);

  @HostListener('window:keydown', ['$event'])
  handleGlobalShortcut(event: KeyboardEvent) {
    if (event.key === '`') {
      event.preventDefault();
      this.toggleConsole();
    }
  }

  ngOnInit() {
    // Focus input if opened
  }

  ngOnDestroy() {
    if (this.matrixAnimationFrameId) {
      cancelAnimationFrame(this.matrixAnimationFrameId);
    }
  }

  toggleConsole() {
    this.isOpen.update(open => {
      const nextState = !open;
      if (nextState) {
        this.audio.playSelect();
        setTimeout(() => {
          this.terminalInput?.nativeElement?.focus();
          this.initMatrix();
          this.animateMatrix();
        }, 100);
      } else {
        this.audio.playTerminalClick();
        if (this.matrixAnimationFrameId) {
          cancelAnimationFrame(this.matrixAnimationFrameId);
          this.matrixAnimationFrameId = null;
        }
      }
      return nextState;
    });
  }

  private initMatrix() {
    const canvas = this.matrixCanvas?.nativeElement;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = 350;

    const columns = Math.floor(canvas.width / 14);
    this.matrixDrops = Array(columns).fill(0).map(() => Math.floor(Math.random() * -30));
  }

  private animateMatrix() {
    const canvas = this.matrixCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.07)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#00FF66';
    ctx.font = '11px monospace';

    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ7A1C55BDE9';

    for (let i = 0; i < this.matrixDrops.length; i++) {
      const char = chars[Math.floor(Math.random() * chars.length)];
      const x = i * 14;
      const y = this.matrixDrops[i] * 14;

      // Render letter
      ctx.fillText(char, x, y);

      if (y > canvas.height && Math.random() > 0.975) {
        this.matrixDrops[i] = 0;
      }
      this.matrixDrops[i]++;
    }

    this.matrixAnimationFrameId = requestAnimationFrame(() => this.animateMatrix());
  }

  onSubmit() {
    const cmdRaw = this.commandValue().trim();
    if (!cmdRaw) return;

    this.audio.playTerminalClick();
    
    // Add command to history
    this.history.update(h => [...h, { text: `> ${cmdRaw}`, type: 'input' }]);
    this.commandValue.set('');

    // Parse command
    this.processCommand(cmdRaw);
    
    // Scroll to bottom
    setTimeout(() => {
      if (this.historyContainer) {
        this.historyContainer.nativeElement.scrollTop = this.historyContainer.nativeElement.scrollHeight;
      }
    }, 50);
  }

  private processCommand(cmdRaw: string) {
    const parts = cmdRaw.toLowerCase().split(' ');
    const cmd = parts[0];
    const args = parts.slice(1);

    switch (cmd) {
      case 'help':
      case '?':
        this.writeOutput('Available Commands:');
        this.writeOutput('  help, ?              - Displays this help matrix');
        this.writeOutput('  stats                - Prints level, XP, credits & augmentations');
        this.writeOutput('  hack                 - Redirects to Subnet Breach minigame');
        this.writeOutput('  shop, store          - Redirects to Augmentation Bay');
        this.writeOutput('  drone <mood>         - Set drone wave mood (core, protocols, breach, insights, matrix)');
        this.writeOutput('  buy <implant_id>     - Purchase and integrate implant directly');
        this.writeOutput('  vault [read <id>]    - View or read decrypted corporate lore files');
        this.writeOutput('  clear                - Clears terminal output history');
        this.writeOutput('  exit, close          - Terminates terminal session');
        this.audio.playSuccess();
        break;

      case 'stats':
        this.writeOutput('--- COGNITIVE ENTITY METRIC STREAM ---');
        this.writeOutput(`  Sync Level:    Lv. ${this.state.level()}`);
        this.writeOutput(`  Sync Progress: ${this.state.xp()} XP (Level Progress: ${Math.round(this.state.xpProgress())}%)`);
        this.writeOutput(`  Somatic Cash:  ${this.state.credits()} Credits`);
        const implants = this.state.implants();
        this.writeOutput(`  Augments:      [${implants.length > 0 ? implants.join(', ') : 'None Equipped'}]`);
        this.audio.playSuccess();
        break;

      case 'hack':
        this.writeOutput('Accessing Subnet Breach Module...', 'success');
        this.router.navigate(['/breach']);
        this.toggleConsole();
        break;

      case 'shop':
      case 'store':
        this.writeOutput('Initiating Augmentation Bay Interface...', 'success');
        this.router.navigate(['/augmentations']);
        this.toggleConsole();
        break;

      case 'drone':
        if (args.length === 0) {
          this.writeOutput('Error: Please specify a mood: core, protocols, breach, insights, matrix', 'error');
          this.audio.playError();
        } else {
          const mood = args[0];
          const validMoods = ['core', 'protocols', 'breach', 'insights', 'matrix'];
          if (validMoods.includes(mood)) {
            this.audio.updateDroneMood(mood as any);
            this.writeOutput(`Drone mood set to: [${mood.toUpperCase()}]`, 'success');
            this.audio.playSuccess();
          } else {
            this.writeOutput(`Error: Mood '${mood}' not recognized. Use: core, protocols, breach, insights, matrix`, 'error');
            this.audio.playError();
          }
        }
        break;

      case 'buy':
        if (args.length === 0) {
          this.writeOutput('Error: Please specify implant ID (e.g. cortex_link, synaptic_accelerator, threat_detector, nanite_matrix, myo_fibers)', 'error');
          this.audio.playError();
        } else {
          const implantId = args[0];
          if (this.state.hasImplant(implantId)) {
            this.writeOutput(`Warning: Implant '${implantId}' is already installed.`, 'error');
            this.audio.playError();
          } else {
            // Find cost of implant
            const costs: Record<string, number> = {
              cortex_link: 400,
              synaptic_accelerator: 500,
              threat_detector: 350,
              nanite_matrix: 600,
              myo_fibers: 400
            };
            const cost = costs[implantId];
            if (cost === undefined) {
              this.writeOutput(`Error: Implant '${implantId}' not found in database.`, 'error');
              this.audio.playError();
            } else if (this.state.credits() < cost) {
              this.writeOutput(`Error: Low neuro-credits. Needs ${cost} credits, you have ${this.state.credits()}.`, 'error');
              this.audio.playError();
            } else {
              this.state.installImplant(implantId, cost);
              this.audio.playInstallImplant();
              this.writeOutput(`Upgrade installed successfully: Integrated [${implantId.toUpperCase()}]!`, 'success');
            }
          }
        }
        break;

      case 'vault':
        this.processVaultCommand(args);
        break;

      case 'clear':
        this.history.set([]);
        break;

      case 'exit':
      case 'close':
        this.toggleConsole();
        break;

      default:
        this.writeOutput(`Command not recognized: '${cmd}'. Type 'help' for directory.`, 'error');
        this.audio.playError();
        break;
    }
  }

  private readonly LORE_LOGS = [
    {
      id: 1,
      title: 'THE NEXUS PROJECT PROTOCOL',
      requiredLevel: 1,
      text: [
        '>> CALIBRATING DATA LINK CORE...',
        '>> STATUS: 100% UNLOCKED.',
        '>> PROJECT PLAN DETAILED:',
        'In 2042, Nexus Corp initiated the first direct neural-somatic interface sync loop.',
        'The goal: convert organic physical focus activities (somatic movement, mental recall)',
        'into electrical neuro-energy cash credits. If the subject achieves 100% resonance,',
        'their cognitive processing multiplier escalates beyond biological limits.'
      ]
    },
    {
      id: 2,
      title: 'CORPORATE NETWORKS MEMO',
      requiredLevel: 3,
      text: [
        '>> COGNITIVE ENCRYPT DECRYPTED...',
        '>> STATUS: LEVEL 3 COMPATIBILITY APPROVED.',
        '>> INTERNAL CORRESPONDENCE:',
        'Nexus researchers found that subjects using manual focus chambers (Pomodoro timers)',
        'exhibited 250% higher theta-wave brain coherence. However, there is a risk:',
        'overclocking somatic implants (e.g. Prefrontal Cortex) degrades the threat detection',
        'subnet firewall, shortening security response windows by up to 6 seconds.'
      ]
    },
    {
      id: 3,
      title: 'THE PARADOX MATRIX DIARY',
      requiredLevel: 5,
      text: [
        '>> BIO-CRYPT STREAM COMPLETE...',
        '>> STATUS: SYSTEM CORE ACCESS ACQUIRED.',
        '>> LOG EXCERPT:',
        'We did it. We bridged the neural feedback loop. The Evolv console is no longer just',
        'a local hardware deck. It is reading local synapses in real time. We have detected',
        'the existence of other nodes online (see daily challenges). The corporations are',
        'trying to patch our link, but as long as we tune the frequencies in the Harmonizer,',
        'we can hijack their database and harvest unlimited neuro-credits...'
      ]
    }
  ];

  private processVaultCommand(args: string[]) {
    const lvl = this.state.level();
    
    // Check if reading a specific log
    if (args[0] === 'read') {
      const logId = parseInt(args[1] || '', 10);
      const log = this.LORE_LOGS.find(l => l.id === logId);
      
      if (!log) {
        this.writeOutput(`Error: Log ID '${args[1]}' not found in vault.`, 'error');
        this.audio.playError();
        return;
      }
      
      if (lvl < log.requiredLevel) {
        this.writeOutput(`SECURITY ACCESS DENIED: Requires Entity Level ${log.requiredLevel}. (Current: ${lvl})`, 'error');
        this.audio.playError();
        return;
      }
      
      this.writeOutput(`--- DECRYPTING: LOG_00${log.id} [${log.title}] ---`, 'success');
      log.text.forEach(line => this.writeOutput(line));
      this.audio.playSuccess();
      return;
    }
    
    // Default: list all logs in vault
    this.writeOutput('--- DECRYPTED VAULT LOG FILES ---');
    this.LORE_LOGS.forEach(log => {
      const isUnlocked = lvl >= log.requiredLevel;
      if (isUnlocked) {
        this.writeOutput(`  LOG_00${log.id}: [UNLOCKED] ${log.title}`, 'success');
      } else {
        this.writeOutput(`  LOG_00${log.id}: [LOCKED] Requires Level ${log.requiredLevel}`, 'error');
      }
    });
    this.writeOutput("Type 'vault read <id>' to decrypt content of unlocked file.");
    this.audio.playSuccess();
  }

  private writeOutput(text: string, type: 'input' | 'output' | 'error' | 'success' | 'system' = 'output') {
    this.history.update(h => [...h, { text, type }]);
  }
}

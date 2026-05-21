import { Component, OnInit, OnDestroy, inject, signal, computed, HostListener } from '@angular/core';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { NgClass, NgIf, NgFor } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface ScrambledChar {
  char: string;
  originalIndex: number;
  used: boolean;
}

interface AnswerChar {
  char: string;
  scrambledIndex: number;
}

@Component({
  selector: 'app-cipher',
  standalone: true,
  imports: [NgClass, NgIf, NgFor, FormsModule],
  templateUrl: './cipher.component.html',
  styleUrl: './cipher.component.scss'
})
export class CipherComponent implements OnInit, OnDestroy {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);

  private PUZZLES: any[] = [
    { word: 'ASYNC', hint: 'A C# modifier to execute code asynchronously without blocking threads.', category: 'IT & .NET' },
    { word: 'NEXUS', hint: 'The central core database system of the corporation.', category: 'Cybernetic' }
  ];

  // Category Configuration
  categories = ['IT & .NET', 'Science', 'Countries', 'Cybernetic'];
  selectedCategory = signal<string>('IT & .NET');

  // Game state signals
  stage = signal<number>(1);
  currentWord = signal<string>('');
  currentHint = signal<string>('');
  scrambledLetters = signal<ScrambledChar[]>([]);
  userAnswer = signal<AnswerChar[]>([]);
  timeLeft = signal<number>(45);
  gameStatus = signal<'READY' | 'ACTIVE' | 'SOLVED' | 'FAILED'>('READY');
  hintUsed = signal<boolean>(false);
  
  private timerInterval: any = null;

  changeCategory(cat: string) {
    this.selectedCategory.set(cat);
    this.stage.set(1);
    this.initStagePuzzle();
    this.audio.playSelect();
  }

  // Dynamic reward estimates based on Stage count
  xpReward = computed(() => this.stage() * 100);
  creditsReward = computed(() => this.stage() * 150);

  // Remaining letters to match length
  emptySlots = computed(() => {
    const wordLen = this.currentWord().length;
    const ansLen = this.userAnswer().length;
    return Array(Math.max(0, wordLen - ansLen)).fill('');
  });

  // Track keyup triggers
  @HostListener('window:keyup', ['$event'])
  handleKeyboardInput(event: KeyboardEvent) {
    if (this.gameStatus() !== 'ACTIVE') return;

    const key = event.key.toUpperCase();
    
    if (key === 'BACKSPACE') {
      this.removeLastChar();
    } else if (key === 'ESCAPE') {
      this.clearAnswer();
    } else if (key.length === 1 && key >= 'A' && key <= 'Z') {
      // Find matching unused character in scrambled pool
      const index = this.scrambledLetters().findIndex(l => l.char === key && !l.used);
      if (index !== -1) {
        this.selectChar(index);
      }
    }
  }

  async ngOnInit() {
    this.audio.updateDroneMood('breach');
    try {
      const response = await fetch('assets/data/puzzles.json');
      if (response.ok) {
        this.PUZZLES = await response.json();
      }
    } catch (e) {
      console.error('Error fetching puzzles.json:', e);
    }
    this.initStagePuzzle();
  }

  initStagePuzzle() {
    this.clearInterval();
    this.userAnswer.set([]);
    this.hintUsed.set(false);

    // Select words based on stage progression length scaling
    const stg = this.stage();
    const cat = this.selectedCategory();
    const categoryList = this.PUZZLES.filter(p => p.category === cat);
    
    let puzzleList = categoryList;
    if (stg === 1) {
      puzzleList = categoryList.filter(p => p.word.length <= 6);
    } else if (stg === 2 || stg === 3) {
      puzzleList = categoryList.filter(p => p.word.length >= 6 && p.word.length <= 8);
    } else {
      puzzleList = categoryList.filter(p => p.word.length >= 9);
    }

    // Fallback if no matching lengths
    if (puzzleList.length === 0) {
      puzzleList = categoryList;
    }

    const puzzle = puzzleList[Math.floor(Math.random() * puzzleList.length)];
    this.currentWord.set(puzzle.word);
    this.currentHint.set(puzzle.hint);

    // Scramble letters
    const scrambled = this.scramble(puzzle.word);
    const letters: ScrambledChar[] = scrambled.split('').map((char, index) => ({
      char,
      originalIndex: index,
      used: false
    }));
    
    this.scrambledLetters.set(letters);
    
    // Scale timer duration to stage index (harder as stage goes up)
    const duration = Math.max(15, 50 - stg * 4);
    this.timeLeft.set(duration);
    this.gameStatus.set('ACTIVE');

    // Run clock loop
    this.timerInterval = setInterval(() => {
      this.timeLeft.update(t => {
        if (t <= 1) {
          this.triggerFailure();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  private scramble(word: string): string {
    let scrambled = word;
    let attempts = 0;
    while (scrambled === word && attempts < 20) {
      const arr = word.split('');
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      scrambled = arr.join('');
      attempts++;
    }
    return scrambled;
  }

  selectChar(scrambledIndex: number) {
    if (this.gameStatus() !== 'ACTIVE') return;
    const letters = this.scrambledLetters();
    if (letters[scrambledIndex].used) return;

    // Set used
    letters[scrambledIndex].used = true;
    this.scrambledLetters.set([...letters]);

    // Push to output answers
    this.userAnswer.update(ans => [...ans, { char: letters[scrambledIndex].char, scrambledIndex }]);
    this.audio.playTerminalClick();

    // Auto-check answer when full length met
    if (this.userAnswer().length === this.currentWord().length) {
      this.checkAnswer();
    }
  }

  removeChar(outputIndex: number) {
    if (this.gameStatus() !== 'ACTIVE') return;
    const ans = this.userAnswer();
    const item = ans[outputIndex];
    if (!item) return;

    // Return to scrambled unused status
    const letters = this.scrambledLetters();
    letters[item.scrambledIndex].used = false;
    this.scrambledLetters.set([...letters]);

    // Remove from answer array
    ans.splice(outputIndex, 1);
    this.userAnswer.set([...ans]);
    this.audio.playTerminalClick();
  }

  private removeLastChar() {
    const len = this.userAnswer().length;
    if (len > 0) {
      this.removeChar(len - 1);
    }
  }

  clearAnswer() {
    if (this.gameStatus() !== 'ACTIVE') return;
    this.userAnswer.set([]);
    this.scrambledLetters.update(letters => letters.map(l => ({ ...l, used: false })));
    this.audio.playSelect();
  }

  checkAnswer() {
    const current = this.currentWord();
    const answer = this.userAnswer().map(a => a.char).join('');

    if (answer === current) {
      this.triggerSuccess();
    } else {
      this.audio.playError();
    }
  }

  decipherHint() {
    if (this.gameStatus() !== 'ACTIVE') return;
    
    // Check credits
    if (this.state.credits() < 50) {
      this.audio.playError();
      return;
    }

    // Spend 50 credits
    this.state.credits.update(c => c - 50);
    this.hintUsed.set(true);
    this.audio.playSuccess();

    // Find the first letter in currentWord that is NOT correctly solved in the userAnswer
    const solved = this.userAnswer();
    const targetWord = this.currentWord();
    
    let targetCharIndex = -1;
    for (let i = 0; i < targetWord.length; i++) {
      if (!solved[i] || solved[i].char !== targetWord[i]) {
        targetCharIndex = i;
        break;
      }
    }

    if (targetCharIndex !== -1) {
      // Clear answers from that mismatch index onwards to force correct positioning
      this.scrambledLetters.update(letters => letters.map(l => ({ ...l, used: false })));
      
      const newAnswer: AnswerChar[] = [];
      for (let i = 0; i <= targetCharIndex; i++) {
        const correctChar = targetWord[i];
        
        // Find unused match in scrambled pool
        const scrambledIdx = this.scrambledLetters().findIndex(l => l.char === correctChar && !l.used);
        if (scrambledIdx !== -1) {
          this.scrambledLetters()[scrambledIdx].used = true;
          newAnswer.push({ char: correctChar, scrambledIndex: scrambledIdx });
        }
      }
      this.userAnswer.set(newAnswer);

      // Trigger automatic checks if solved this way
      if (this.userAnswer().length === this.currentWord().length) {
        this.checkAnswer();
      }
    }
  }

  bypassCipher() {
    if (this.gameStatus() !== 'ACTIVE') return;
    this.hintUsed.set(true);
    
    // Auto-fill correct word
    const targetWord = this.currentWord();
    this.scrambledLetters.update(letters => letters.map(l => ({ ...l, used: true })));
    
    const ans: AnswerChar[] = targetWord.split('').map((char, index) => ({
      char,
      scrambledIndex: index
    }));
    this.userAnswer.set(ans);
    
    this.triggerSuccess(true); // pass bypassed flag to halve rewards
  }

  private triggerSuccess(isBypassed = false) {
    this.clearInterval();
    this.gameStatus.set('SOLVED');
    this.audio.playLevelUp();

    let credits = this.creditsReward();
    let xp = this.xpReward();

    if (this.hintUsed() || isBypassed) {
      credits = Math.round(credits / 2);
      xp = Math.round(xp / 2);
    }

    // Payout rewards
    this.state.completeBreach(xp, credits);
  }

  private triggerFailure() {
    this.clearInterval();
    this.gameStatus.set('FAILED');
    this.audio.playError();
  }

  advanceNextStage() {
    this.stage.update(s => s + 1);
    this.initStagePuzzle();
  }

  restartGame() {
    this.stage.set(1);
    this.initStagePuzzle();
  }

  private clearInterval() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  ngOnDestroy() {
    this.clearInterval();
  }
}

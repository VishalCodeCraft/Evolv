import { Injectable, signal, computed, effect } from '@angular/core';

export interface Protocol {
  id: string;
  title: string;
  completed: boolean;
  xpReward: number;
  category: 'Physical' | 'Mental' | 'Neural';
}

export interface Goal {
  id: string;
  title: string;
  progress: number;
  category: 'Physical' | 'Mental' | 'Neural';
}

export interface XpHistory {
  date: string;
  xp: number;
  goalActivity?: number;
}

@Injectable({
  providedIn: 'root'
})
export class EvolutionStateService {
  private readonly STORAGE_KEY = 'evolv_state_v5';

  // Core Stats
  xp = signal<number>(0);
  credits = signal<number>(100); // Spendable cybernetic currency
  implants = signal<string[]>([]); // Array of installed implant IDs
  level = computed(() => Math.floor(this.xp() / 1000) + 1);
  xpToNextLevel = computed(() => 1000 - (this.xp() % 1000));
  xpProgress = computed(() => (this.xp() % 1000) / 10); // Percentage 0-100

  // Overclock state for each implant: 'normal' | 'overclock' | 'underclock'
  overclockStates = signal<Record<string, 'normal' | 'overclock' | 'underclock'>>({});

  // Daily Cyber-Quests
  quests = signal<{ id: string, label: string, target: number, current: number, rewarded: boolean, credits: number }[]>([]);

  // Streak
  momentumChain = signal<number>(1);
  lastActiveDate = signal<string>('');

  // Data
  dailyProtocols = signal<Protocol[]>([
    { id: '1', title: 'Neural Sync (Meditation)', completed: false, xpReward: 50, category: 'Neural' },
    { id: '2', title: 'Physical Ascension (Workout)', completed: false, xpReward: 150, category: 'Physical' },
    { id: '3', title: 'Data Assimilation (Reading)', completed: false, xpReward: 100, category: 'Mental' },
  ]);

  smartGoals = signal<Goal[]>([
    { id: '1', title: 'Master Quantum Computing', progress: 0, category: 'Mental' },
    { id: '2', title: 'Achieve Peak Vitality', progress: 0, category: 'Physical' },
  ]);

  xpHistory = signal<XpHistory[]>([
    { date: 'Today', xp: 0, goalActivity: 0 }
  ]);

  // Dynamic Hacking time offset from overclocking
  breachTimerPenalty = computed(() => {
    let penalty = 0;
    const states = this.overclockStates();
    for (const key of Object.keys(states)) {
      if (this.hasImplant(key)) {
        const mode = states[key];
        if (mode === 'overclock') {
          penalty += 6;
        } else if (mode === 'underclock') {
          penalty -= 6;
        }
      }
    }
    return penalty;
  });

  constructor() {
    this.loadState();
    this.initDailyQuests();

    effect(() => {
      this.saveState();
    });
  }

  getImplantMultiplier(id: string, baseValue: number, overclockValue: number, underclockValue: number): number {
    if (!this.hasImplant(id)) return 1.0;
    const mode = this.overclockStates()[id] || 'normal';
    if (mode === 'overclock') return overclockValue;
    if (mode === 'underclock') return underclockValue;
    return baseValue;
  }

  setOverclockState(implantId: string, mode: 'normal' | 'overclock' | 'underclock') {
    this.overclockStates.update(states => {
      const next = { ...states, [implantId]: mode };
      return next;
    });
    this.incrementQuestProgress('augment');
  }

  initDailyQuests() {
    if (this.quests().length === 0) {
      this.quests.set([
        { id: 'focus', label: 'Complete 1 Synaptic Focus Session', target: 1, current: 0, rewarded: false, credits: 120 },
        { id: 'hack', label: 'Breach 2 Firewall Subnets', target: 2, current: 0, rewarded: false, credits: 150 },
        { id: 'augment', label: 'Install or Recalibrate 1 Implant', target: 1, current: 0, rewarded: false, credits: 100 }
      ]);
    }
  }

  incrementQuestProgress(actionType: string) {
    this.quests.update(qList => {
      return qList.map(q => {
        if (q.id === actionType && q.current < q.target) {
          const nextVal = q.current + 1;
          if (nextVal >= q.target && !q.rewarded) {
            this.addCredits(q.credits);
            return { ...q, current: nextVal, rewarded: true };
          }
          return { ...q, current: nextVal };
        }
        return q;
      });
    });
  }

  // --- Actions ---

  hasImplant(id: string): boolean {
    return this.implants().includes(id);
  }

  installImplant(id: string, cost: number): boolean {
    if (this.credits() >= cost && !this.hasImplant(id)) {
      this.credits.update(c => c - cost);
      this.implants.update(imp => [...imp, id]);
      this.incrementQuestProgress('augment');
      return true;
    }
    return false;
  }

  completeBreach(xpReward: number, creditsReward: number) {
    const mult = this.getImplantMultiplier('nanite_matrix', 1.15, 1.30, 1.05);
    const finalXp = Math.round(xpReward * mult);
    const finalCredits = Math.round(creditsReward * mult);
    this.addXp(finalXp);
    this.addCredits(finalCredits);
    this.incrementQuestProgress('hack');
  }

  completeProtocol(id: string) {
    this.dailyProtocols.update(protocols =>
      protocols.map(p => {
        if (p.id === id && !p.completed) {
          // Multipliers logic
          const naniteMult = this.getImplantMultiplier('nanite_matrix', 1.15, 1.30, 1.05);
          const cortexMult = p.category === 'Mental' ? this.getImplantMultiplier('cortex_link', 1.25, 1.45, 1.10) : 1.0;
          const myoMult = p.category === 'Physical' ? this.getImplantMultiplier('myo_fibers', 1.25, 1.45, 1.10) : 1.0;

          const mult = naniteMult * cortexMult * myoMult;
          const finalXp = Math.round(p.xpReward * mult);
          const finalCredits = Math.round(p.xpReward * mult);

          this.addXp(finalXp);
          this.addCredits(finalCredits);
          this.autoProgressGoals(finalXp, p.category); // Auto-sync protocols to categorized goals
          
          // Temporal Momentum Logic: Only increment once per calendar day
          const today = new Date().toDateString();
          if (this.lastActiveDate() !== today) {
            this.momentumChain.update(c => c + 1);
            this.lastActiveDate.set(today);
          }
          
          return { ...p, completed: true };
        }
        return p;
      })
    );
  }

  private autoProgressGoals(xpGained: number, category: string) {
    // 1 progress point per 10 XP gained
    const progressGain = Math.max(1, Math.floor(xpGained / 10));
    
    this.smartGoals.update(goals => {
      return goals.map(g => {
        // ONLY progress goals of the same category
        if (g.category === category) {
          const newProgress = Math.min(100, g.progress + progressGain);
          const diff = newProgress - g.progress;
          if (diff > 0) {
            this.updateTodayGoalActivity(diff * 5); // Boost goal activity graph
          }
          return { ...g, progress: newProgress };
        }
        return g;
      });
    });
  }

  addProtocol(title: string, xpReward: number, category: 'Physical' | 'Mental' | 'Neural' = 'Neural') {
    const newProtocol: Protocol = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      completed: false,
      xpReward,
      category
    };
    this.dailyProtocols.update(p => [...p, newProtocol]);
  }

  deleteProtocol(id: string) {
    this.dailyProtocols.update(protocols => protocols.filter(p => p.id !== id));
  }

  addGoal(title: string, category: 'Physical' | 'Mental' | 'Neural' = 'Neural') {
    const newGoal: Goal = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      progress: 0,
      category
    };
    this.smartGoals.update(goals => [...goals, newGoal]);
  }

  updateGoalProgress(id: string, newProgress: number) {
    this.smartGoals.update(goals => {
      const updated = goals.map(g => {
        if (g.id === id) {
          const progressDiff = newProgress - g.progress;
          if (progressDiff > 0) this.updateTodayGoalActivity(progressDiff * 2);
          return { ...g, progress: Math.min(100, Math.max(0, newProgress)) };
        }
        return g;
      });
      return updated.filter(g => g.progress < 100);
    });
  }

  deleteGoal(id: string) {
    this.smartGoals.update(goals => goals.filter(g => g.id !== id));
  }

  private addXp(amount: number) {
    this.xp.update(current => {
      const newXp = current + amount;
      this.updateTodayHistory(newXp);
      return newXp;
    });
  }

  addCredits(amount: number) {
    this.credits.update(current => current + amount);
  }

  private updateTodayHistory(newXp: number) {
    this.xpHistory.update(history => {
      const newHistory = [...history];
      newHistory[newHistory.length - 1].xp = newXp;
      return newHistory;
    });
  }

  private updateTodayGoalActivity(amount: number) {
    this.xpHistory.update(history => {
      const newHistory = [...history];
      const today = newHistory[newHistory.length - 1];
      today.goalActivity = (today.goalActivity || 0) + amount;
      return newHistory;
    });
  }

  // --- Persistence ---

  private saveState() {
    if (typeof localStorage !== 'undefined') {
      const state = {
        xp: this.xp(),
        credits: this.credits(),
        implants: this.implants(),
        momentumChain: this.momentumChain(),
        lastActiveDate: this.lastActiveDate(),
        dailyProtocols: this.dailyProtocols(),
        smartGoals: this.smartGoals(),
        xpHistory: this.xpHistory(),
        overclockStates: this.overclockStates(),
        quests: this.quests()
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
    }
  }

  private loadState() {
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.xp !== undefined) this.xp.set(parsed.xp);
          if (parsed.credits !== undefined) this.credits.set(parsed.credits);
          if (parsed.implants !== undefined) this.implants.set(parsed.implants);
          if (parsed.momentumChain !== undefined) this.momentumChain.set(parsed.momentumChain);
          if (parsed.lastActiveDate !== undefined) this.lastActiveDate.set(parsed.lastActiveDate);
          if (parsed.dailyProtocols) this.dailyProtocols.set(parsed.dailyProtocols);
          if (parsed.smartGoals) this.smartGoals.set(parsed.smartGoals);
          if (parsed.xpHistory) this.xpHistory.set(parsed.xpHistory);
          if (parsed.overclockStates) this.overclockStates.set(parsed.overclockStates);
          if (parsed.quests) this.quests.set(parsed.quests);
        } catch (e) {
          console.error("Failed to load Evolv state", e);
        }
      }
    }
  }
}

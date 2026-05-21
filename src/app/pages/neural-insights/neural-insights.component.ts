import { Component, ViewChild, inject, effect, signal, computed, OnInit } from '@angular/core';
import { EvolutionStateService } from '../../services/evolution-state.service';
import { AudioSynthService } from '../../services/audio-synth.service';
import { ChartComponent, NgApexchartsModule } from 'ng-apexcharts';
import { ApexAxisChartSeries, ApexChart, ApexXAxis, ApexDataLabels, ApexTooltip, ApexStroke, ApexGrid, ApexTheme, ApexFill, ApexNonAxisChartSeries, ApexPlotOptions } from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  stroke: ApexStroke;
  tooltip: ApexTooltip;
  dataLabels: ApexDataLabels;
  grid: ApexGrid;
  theme: ApexTheme;
  fill: ApexFill;
};

export type GoalChartOptions = {
  series: ApexNonAxisChartSeries;
  chart: ApexChart;
  plotOptions: ApexPlotOptions;
  labels: string[];
  stroke: ApexStroke;
  fill: ApexFill;
  theme: ApexTheme;
};

@Component({
  selector: 'app-neural-insights',
  standalone: true,
  imports: [NgApexchartsModule],
  templateUrl: './neural-insights.component.html',
  styleUrl: './neural-insights.component.scss'
})
export class NeuralInsightsComponent implements OnInit {
  state = inject(EvolutionStateService);
  audio = inject(AudioSynthService);
  
  ngOnInit() {
    this.audio.updateDroneMood('insights');
  }
  
  @ViewChild("chart") chart!: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  public goalChartOptions: Partial<GoalChartOptions>;

  // Derived stats using computed
  peakOutput = computed(() => {
    const data = this.state.xpHistory().map(h => h.xp);
    return Math.max(...data, 0);
  });
  
  averageFlow = computed(() => {
    const data = this.state.xpHistory().map(h => h.xp);
    if (data.length === 0) return 0;
    const avg = data.reduce((a, b) => a + b, 0) / data.length;
    const peak = this.peakOutput();
    if (peak === 0) return 0;
    return Math.min(100, Math.round((avg / peak) * 100));
  });
  
  evolutionRate = computed(() => {
    const data = this.state.xpHistory().map(h => h.xp);
    if (data.length === 0) return 0;
    const first = data[0];
    const last = data[data.length - 1];
    
    if (first === 0) {
      return last > 0 ? 100 : 0;
    }
    return Math.round(((last - first) / first) * 100);
  });

  constructor() {
    this.chartOptions = {
      series: [
        { name: "Neural Sync (XP)", data: [] },
        { name: "Physical Output (Goals)", data: [] }
      ],
      chart: {
        height: 450,
        type: "area",
        background: "transparent",
        toolbar: { show: false },
        animations: {
          enabled: true,
          speed: 800,
          animateGradually: { enabled: true, delay: 150 },
          dynamicAnimation: { enabled: true, speed: 350 }
        }
      },
      theme: { mode: 'dark' },
      dataLabels: { enabled: false },
      stroke: { curve: "smooth", width: 3, colors: ['#8B5CF6', '#00E5FF'] },
      fill: {
        type: "gradient",
        gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 90, 100] },
        colors: ['#8B5CF6', '#00E5FF']
      },
      xaxis: {
        type: "category",
        categories: [],
        axisBorder: { show: false },
        axisTicks: { show: false },
        labels: { style: { colors: '#94A3B8', fontFamily: 'Rajdhani, sans-serif' } }
      },
      grid: { borderColor: 'rgba(255,255,255,0.05)', strokeDashArray: 4, yaxis: { lines: { show: true } } },
      tooltip: { theme: "dark", style: { fontSize: '12px', fontFamily: 'Rajdhani, sans-serif' } }
    };

    this.goalChartOptions = {
      series: [],
      chart: {
        height: 350,
        type: "radialBar",
        background: "transparent",
        animations: {
          enabled: true,
          dynamicAnimation: { speed: 500 }
        }
      },
      plotOptions: {
        radialBar: {
          hollow: { size: "40%", background: "transparent" },
          track: { background: "rgba(255,255,255,0.05)", strokeWidth: "100%", margin: 10 },
          dataLabels: {
            name: { fontSize: "16px", fontFamily: "Rajdhani, sans-serif", color: "#94A3B8" },
            value: { fontSize: "24px", fontFamily: "Orbitron, sans-serif", color: "#F8FAFC", formatter: (val) => val + "%" }
          }
        }
      },
      fill: {
        type: "gradient",
        gradient: { shade: "dark", type: "vertical", gradientToColors: ["#00E5FF", "#F472B6", "#10B981"], stops: [0, 100] },
        colors: ["#8B5CF6", "#EC4899", "#3B82F6"]
      },
      stroke: { lineCap: "round" },
      labels: [],
      theme: { mode: "dark" }
    };

    // Deep Sync Effect for History
    effect(() => {
      const history = this.state.xpHistory();
      
      const categories = history.map(h => h.date);
      const xpData = history.map(h => h.xp);
      const goalData = history.map(h => h.goalActivity || 0); // Fallback for old local storage data
      
      // Completely re-assign object to force Angular change detection and ApexCharts re-render
      this.chartOptions = {
        ...this.chartOptions,
        series: [
          { name: "Neural Sync (XP)", data: xpData },
          { name: "Physical Output (Goals)", data: goalData }
        ],
        xaxis: { ...this.chartOptions.xaxis, categories }
      };
    });

    // Sync Effect for Smart Goals Radial Chart
    effect(() => {
      const goals = this.state.smartGoals();
      const progressData = goals.map(g => g.progress);
      const titleData = goals.map(g => g.title);

      this.goalChartOptions = {
        ...this.goalChartOptions,
        series: progressData.length > 0 ? progressData : [0],
        labels: titleData.length > 0 ? titleData : ['No Active Directives']
      };
    });
  }
}

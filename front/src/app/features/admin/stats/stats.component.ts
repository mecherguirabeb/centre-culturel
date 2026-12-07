import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { SiteContentStore } from '../../../services/site-content.store';
import { SiteMembersStore, isBoy, isGirl } from '../../../services/site-members.store';

Chart.register(...registerables);

@Component({
  selector: 'app-stats-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stats-container">
      <h2>Statistiques</h2>

      <div class="stats-summary">
        <div class="stat-card">
          <div class="stat-number">{{ totalMembers() }}</div>
          <div class="stat-label">Membres inscrits</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ girls() }}</div>
          <div class="stat-label">Filles</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ boys() }}</div>
          <div class="stat-label">Garçons</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ workshopCount() }}</div>
          <div class="stat-label">Inscriptions ateliers</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ activityCount() }}</div>
          <div class="stat-label">Inscriptions activités</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">{{ eventCount() }}</div>
          <div class="stat-label">Inscriptions événements</div>
        </div>
      </div>

      <div class="charts-container">
        <div class="chart-card">
          <h3>Participants par atelier</h3>
          <canvas #workshopChart></canvas>
        </div>
        <div class="chart-card">
          <h3>Participants par activité</h3>
          <canvas #activityChart></canvas>
        </div>
        <div class="chart-card">
          <h3>Participants par événement</h3>
          <canvas #eventChart></canvas>
        </div>
        <div class="chart-card">
          <h3>Genre</h3>
          <canvas #genderChart></canvas>
        </div>
      </div>
    </div>
  `,
  styles: `
    .stats-container { padding: 4px 0 20px; }
    .stats-summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }
    .stat-card {
      background: #fff;
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 8px 20px rgba(29, 77, 80, 0.08);
      text-align: center;
    }
    .stat-number { font-size: 2rem; font-weight: 800; color: #1d4d50; }
    .stat-label { color: #5d6870; font-weight: 700; }
    .charts-container {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 18px;
    }
    .chart-card {
      background: #fff;
      border-radius: 16px;
      padding: 18px;
      box-shadow: 0 8px 20px rgba(29, 77, 80, 0.08);
      min-height: 280px;
    }
    .chart-card h3 { margin: 0 0 12px; color: #1d4d50; font-size: 1.05rem; }
  `,
})
export class StatsComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly siteContent = inject(SiteContentStore);
  private readonly members = inject(SiteMembersStore);

  @ViewChild('workshopChart') workshopCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('activityChart') activityCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('eventChart') eventCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('genderChart') genderCanvas?: ElementRef<HTMLCanvasElement>;

  private charts: Chart<any>[] = [];
  private viewReady = false;

  constructor() {
    effect(() => {
      this.members.members();
      this.siteContent.sections();
      if (this.viewReady) {
        this.renderCharts();
      }
    });
  }

  totalMembers = computed(() => this.members.members().length);
  girls = computed(() => this.members.members().filter((member) => isGirl(member.gender)).length);
  boys = computed(() => this.members.members().filter((member) => isBoy(member.gender)).length);
  workshopCount = computed(() => this.members.members().filter((member) => member.target === 'workshop').length);
  activityCount = computed(() => this.members.members().filter((member) => member.target === 'activity').length);
  eventCount = computed(() => this.members.members().filter((member) => member.target === 'event').length);

  ngOnInit() {
    void this.members.load().then(() => this.renderCharts());
  }

  ngAfterViewInit() {
    this.viewReady = true;
    this.renderCharts();
  }

  ngOnDestroy() {
    this.destroyCharts();
  }

  private countsByTitle(target: 'workshop' | 'activity' | 'event', catalog: Array<{ id?: number; title?: string }>) {
    const members = this.members.members().filter((member) => member.target === target);
    const counts = new Map<string, number>();

    for (const item of catalog) {
      counts.set(item.title || `${target} ${item.id}`, 0);
    }

    for (const member of members) {
      const label = member.refTitle || `${target} ${member.refId}`;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return {
      labels: [...counts.keys()],
      values: [...counts.values()],
    };
  }

  private renderCharts() {
    if (!this.viewReady) {
      return;
    }

    this.destroyCharts();
    const sections = this.siteContent.sections();
    const workshops = this.countsByTitle('workshop', sections.workshops);
    const activities = this.countsByTitle('activity', sections.activities);
    const events = this.countsByTitle('event', sections.events);

    this.charts = [
      this.barChart(this.workshopCanvas, workshops.labels, workshops.values, '#2d7f83'),
      this.barChart(this.activityCanvas, activities.labels, activities.values, '#e3a425'),
      this.barChart(this.eventCanvas, events.labels, events.values, '#4ca9a5'),
      this.doughnutChart(),
    ].filter((chart) => chart !== null) as Chart<any>[];
  }

  private barChart(
    canvas: ElementRef<HTMLCanvasElement> | undefined,
    labels: string[],
    values: number[],
    color: string,
  ) {
    if (!canvas) {
      return null;
    }

    return new Chart(canvas.nativeElement, {
      type: 'bar',
      data: {
        labels: labels.length ? labels : ['Aucune donnée'],
        datasets: [
          {
            label: 'Participants',
            data: values.length ? values : [0],
            backgroundColor: color,
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
      },
    });
  }

  private doughnutChart() {
    if (!this.genderCanvas) {
      return null;
    }

    return new Chart(this.genderCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Filles', 'Garçons', 'Non renseigné'],
        datasets: [
          {
            data: [
              this.girls(),
              this.boys(),
              Math.max(0, this.totalMembers() - this.girls() - this.boys()),
            ],
            backgroundColor: ['#f2c75f', '#2d7f83', '#cbd5e0'],
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } },
      },
    });
  }

  private destroyCharts() {
    for (const chart of this.charts) {
      chart.destroy();
    }
    this.charts = [];
  }
}

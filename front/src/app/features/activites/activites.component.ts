import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContentStore } from '../../services/site-content.store';
import { uniquePhotos } from '../../shared/media-photos';

@Component({
  selector: 'app-activites',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="catalog-page">
      <header class="catalog-header">
        <div>
          <p class="eyebrow">Dose d’art</p>
          <h1 class="page-title">Activités</h1>
          <p class="page-subtitle">Moments créatifs, sorties et rendez-vous animés par notre équipe.</p>
        </div>
        <a [routerLink]="['/']" [fragment]="'activites'" class="back-btn"><span class="arrow" aria-hidden="true">←</span> Retour à l’accueil</a>
      </header>

      <div class="toolbar">
        <label class="search-box" for="activity-search">
          <span>Recherche</span>
          <input id="activity-search" type="text" [value]="searchTerm" (input)="searchTerm = $any($event.target).value" placeholder="Rechercher une activité…" />
        </label>
      </div>

      <div class="card-grid">
        <article class="mini-card" *ngFor="let activity of filteredActivities">
          <div class="mini-card-media" [class.placeholder]="!coverOf(activity)">
            <img *ngIf="coverOf(activity)" [src]="coverOf(activity)" [alt]="activity.title" loading="lazy" />
            <span *ngIf="!coverOf(activity)" aria-hidden="true">✦</span>
            <span class="photo-count" *ngIf="photosOf(activity).length > 1">📷 {{ photosOf(activity).length }} photos</span>
          </div>
          <div class="mini-card-body">
            <span class="tag">Activité</span>
            <h3>{{ activity.title }}</h3>
            <p>{{ activity.description }}</p>
            <p class="card-meta" *ngIf="metaLine(activity)">{{ metaLine(activity) }}</p>
            <div class="card-actions">
              <a [routerLink]="['/activites', activity.id]" class="detail-link">Voir détails <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-state" *ngIf="filteredActivities.length === 0">
        Aucune activité ne correspond à votre recherche.
      </div>
    </div>
  `,
})
export class ActivitesComponent implements OnInit {
  private readonly store = inject(SiteContentStore);

  searchTerm = '';

  get activities() {
    return this.store.sections().activities;
  }

  ngOnInit(): void {
    this.store.load('public');
  }

  photosOf(item: any): string[] {
    return uniquePhotos(item);
  }

  coverOf(item: any): string {
    return this.photosOf(item)[0] ?? '';
  }

  metaLine(item: any): string {
    return [item?.date, item?.time, item?.location].filter(Boolean).join(' • ');
  }

  get filteredActivities() {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.activities;

    return this.activities.filter((activity: any) =>
      `${activity.title} ${activity.subtitle} ${activity.description}`
        .toLowerCase()
        .includes(term)
    );
  }
}
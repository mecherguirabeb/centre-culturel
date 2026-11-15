import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContentStore } from '../../services/site-content.store';
import { uniquePhotos } from '../../shared/media-photos';

@Component({
  selector: 'app-evenements',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="catalog-page">
      <header class="catalog-header">
        <div>
          <p class="eyebrow">Dose d’art</p>
          <h1 class="page-title">Événements et nouveautés</h1>
          <p class="page-subtitle">Expositions, rencontres et temps forts de la vie du centre.</p>
        </div>
        <a [routerLink]="['/']" [fragment]="'evenements'" class="back-btn"><span class="arrow" aria-hidden="true">←</span> Retour à l’accueil</a>
      </header>

      <div class="toolbar">
        <label class="search-box" for="event-search">
          <span>Recherche</span>
          <input id="event-search" type="text" [value]="searchTerm" (input)="searchTerm = $any($event.target).value" placeholder="Rechercher un événement…" />
        </label>
      </div>

      <div class="card-grid">
        <article class="mini-card" *ngFor="let event of filteredEvents">
          <div class="mini-card-media" [class.placeholder]="!coverOf(event)">
            <img *ngIf="coverOf(event)" [src]="coverOf(event)" [alt]="event.title" loading="lazy" />
            <span *ngIf="!coverOf(event)" aria-hidden="true">✦</span>
            <span class="photo-count" *ngIf="photosOf(event).length > 1">📷 {{ photosOf(event).length }} photos</span>
          </div>
          <div class="mini-card-body">
            <span class="tag">{{ event.type || 'Événement' }}</span>
            <h3>{{ event.title }}</h3>
            <p>{{ event.description }}</p>
            <p class="card-meta" *ngIf="metaLine(event)">{{ metaLine(event) }}</p>
            <div class="card-actions">
              <a [routerLink]="['/evenements', event.id]" class="detail-link">Voir détails <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-state" *ngIf="filteredEvents.length === 0">
        Aucune nouveauté ne correspond à votre recherche.
      </div>
    </div>
  `,
})
export class EvenementsComponent implements OnInit {
  private readonly store = inject(SiteContentStore);

  searchTerm = '';

  get events() {
    const rawEvents = this.store.sections().events;
    // Nouveautés non cochées dans la bande d'actualités -> affichées comme événements
    const newsAsEvents = this.store.sections().news
      .filter((news: any) => !news.featuredInTicker)
      .map((news: any) => ({
        id: news.id,
        title: news.title,
        description: news.summary || news.description || '',
        date: news.date || '',
        time: news.time || '',
        location: news.location || 'Dose d’art',
        type: 'Nouveauté',
        cover: news.cover || news.image || (Array.isArray(news.gallery) ? news.gallery[0] : ''),
        gallery: Array.isArray(news.gallery) ? news.gallery : (news.cover || news.image ? [news.cover || news.image] : []),
        isNews: true,
      }));

    return [...rawEvents, ...newsAsEvents];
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

  get filteredEvents() {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.events;

    return this.events.filter((event: any) =>
      `${event.title} ${event.type} ${event.date} ${event.description}`
        .toLowerCase()
        .includes(term)
    );
  }
}
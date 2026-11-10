import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContentStore } from '../../services/site-content.store';
import { uniquePhotos } from '../../shared/media-photos';

@Component({
  selector: 'app-ateliers',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="catalog-page">
      <header class="catalog-header">
        <div>
          <p class="eyebrow">Dose d’art</p>
          <h1 class="page-title">Ateliers du centre</h1>
          <p class="page-subtitle">Des parcours créatifs pour tous les âges, animés par nos formateurs.</p>
        </div>
        <a [routerLink]="['/']" [fragment]="'ateliers'" class="back-btn"><span class="arrow" aria-hidden="true">←</span> Retour à l’accueil</a>
      </header>

      <div class="toolbar">
        <label class="search-box" for="atelier-search">
          <span>Recherche</span>
          <input id="atelier-search" type="text" [value]="searchTerm" (input)="searchTerm = $any($event.target).value" placeholder="Rechercher un atelier, une catégorie…" />
        </label>
      </div>

      <div class="card-grid">
        <article class="mini-card" *ngFor="let workshop of filteredWorkshops">
          <div class="mini-card-media" [class.placeholder]="!coverOf(workshop)">
            <img *ngIf="coverOf(workshop)" [src]="coverOf(workshop)" [alt]="workshop.title" loading="lazy" />
            <span *ngIf="!coverOf(workshop)" aria-hidden="true">✦</span>
            <span class="photo-count" *ngIf="photosOf(workshop).length > 1">📷 {{ photosOf(workshop).length }} photos</span>
          </div>
          <div class="mini-card-body">
            <span class="tag">{{ workshop.category }}</span>
            <h3>{{ workshop.title }}</h3>
            <p>{{ workshop.description }}</p>
            <p class="card-meta" *ngIf="workshop.age || workshop.seats">{{ workshop.age }}<ng-container *ngIf="workshop.age && workshop.seats"> • </ng-container>{{ workshop.seats }}</p>
            <div class="card-actions">
              <a [routerLink]="['/ateliers', workshop.id]" class="detail-link">Voir détails <span aria-hidden="true">→</span></a>
            </div>
          </div>
        </article>
      </div>

      <div class="empty-state" *ngIf="filteredWorkshops.length === 0">
        Aucun atelier ne correspond à votre recherche.
      </div>
    </div>
  `,
})
export class AteliersComponent implements OnInit {
  private readonly store = inject(SiteContentStore);

  searchTerm = '';

  get workshops() {
    return this.store.sections().workshops;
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

  get filteredWorkshops() {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.workshops;

    return this.workshops.filter((workshop: any) =>
      `${workshop.title} ${workshop.category} ${workshop.description}`
        .toLowerCase()
        .includes(term)
    );
  }
}
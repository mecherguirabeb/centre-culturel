import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SiteContentStore } from '../../services/site-content.store';

@Component({
  selector: 'app-formateurs',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="catalog-page">
      <header class="catalog-header">
        <div>
          <p class="eyebrow">Dose d’art</p>
          <h1>Nos formateurs</h1>
        </div>
        <a [routerLink]="['/']" [fragment]="'formateurs'" class="back-link">← Retour à la section formateurs</a>
      </header>

      <div class="toolbar">
        <label class="search-box" for="trainer-search">
          <span>Recherche</span>
          <input id="trainer-search" type="text" [value]="searchTerm" (input)="searchTerm = $any($event.target).value" placeholder="Rechercher un formateur..." />
        </label>
      </div>

      <div class="card-grid">
        <article class="mini-card" *ngFor="let trainer of filteredTrainers">
          <img [src]="trainer.image" [alt]="trainer.name + ' ' + trainer.firstname" />
          <div class="mini-card-body">
            <span class="tag">{{ trainer.specialty }}</span>
            <h3>{{ trainer.name }} {{ trainer.firstname }}</h3>
            <p>{{ trainer.workshop }}</p>
          </div>
        </article>
      </div>

      <div class="empty-state" *ngIf="filteredTrainers.length === 0">
        Aucun formateur ne correspond à votre recherche.
      </div>
    </div>
  `,
  styles: [
    `
      .catalog-page { max-width: 1200px; margin: 0 auto; padding: 40px 20px 80px; }
      .catalog-header { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 24px; }
      .eyebrow { text-transform: uppercase; letter-spacing: 0.14em; color: #2d7f83; font-size: 0.72rem; font-weight: 700; }
      h1 { margin: 8px 0 0; font-size: clamp(2rem, 4vw, 3rem); }
      .back-link { color: #2d7f83; text-decoration: none; font-weight: 700; }
      .toolbar { margin-bottom: 24px; }
      .search-box { display: flex; flex-direction: column; gap: 8px; max-width: 420px; color: #2d7f83; font-weight: 700; }
      .search-box input { border: 1px solid rgba(45,127,131,0.2); border-radius: 999px; padding: 12px 16px; font-size: 1rem; background: white; }
      .card-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 24px; }
      .mini-card { border-radius: 24px; overflow: hidden; background: #fff; box-shadow: 0 18px 40px rgba(31, 72, 78, 0.08); }
      .mini-card img { width: 100%; height: 220px; object-fit: cover; }
      .mini-card-body { padding: 18px; }
      .tag { display: inline-block; background: rgba(45,127,131,0.1); color: #2d7f83; border-radius: 999px; padding: 6px 10px; font-size: 0.7rem; font-weight: 700; }
      h3 { margin: 14px 0 10px; font-size: 1.2rem; }
      p { margin: 0; color: #495d62; line-height: 1.7; }
      .empty-state { margin-top: 18px; background: rgba(45,127,131,0.06); border: 1px solid rgba(45,127,131,0.14); color: #2d7f83; padding: 16px; border-radius: 16px; }
      @media (max-width: 600px) {
        .catalog-page { padding: 20px 14px 60px; }
        .catalog-header { flex-direction: column; align-items: flex-start; }
        .card-grid { grid-template-columns: 1fr; gap: 18px; }
        .mini-card { padding: 16px 12px; text-align: center; box-shadow: none; background: transparent; }
        .mini-card img { width: 136px; height: 136px; margin: 0 auto 12px; border-radius: 50%; border: 4px solid #fff; box-shadow: 0 10px 24px rgba(18, 49, 47, 0.12); }
        .mini-card-body { padding: 6px 4px; }
      }
    `,
  ],
})
export class FormateursComponent implements OnInit {
  private readonly store = inject(SiteContentStore);

  searchTerm = '';

  get trainers() {
    return this.store.sections().trainers;
  }

  ngOnInit(): void {
    this.store.load('public');
  }

  get filteredTrainers() {
    const term = this.searchTerm.trim().toLowerCase();
    if (!term) return this.trainers;

    return this.trainers.filter((trainer) =>
      `${trainer.name} ${trainer.firstname} ${trainer.specialty} ${trainer.workshop}`
        .toLowerCase()
        .includes(term)
    );
  }
}

import { CommonModule, Location } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Workshop } from '../../shared/models/workshop.model';
import { SiteContentStore } from '../../services/site-content.store';
import { PhotoGalleryComponent } from '../../shared/components/photo-gallery/photo-gallery.component';
import { WorkshopSignupComponent } from '../../shared/components/signup/workshop-signup.component';
import { goBackOr } from '../../shared/back-navigation';

@Component({
  selector: 'app-atelier-detail',
  standalone: true,
  imports: [CommonModule, PhotoGalleryComponent, WorkshopSignupComponent],
  template: `
    <div class="detail-page" [class.has-backdrop]="!!backgroundImage" *ngIf="workshop as item">
      <div class="detail-backdrop" *ngIf="backgroundImage" aria-hidden="true">
        <img [src]="backgroundImage" alt="" />
      </div>
      <div class="page-top">
        <div>
          <p class="eyebrow">Atelier</p>
          <h1 class="page-title">{{ item.title }}</h1>
          <p class="page-subtitle">{{ item.category }}</p>
        </div>
        <button class="back-btn" type="button" (click)="goBack()"><span class="arrow" aria-hidden="true">←</span> Retour à la page précédente</button>
      </div>

      <app-photo-gallery [photos]="photos" [title]="item.title"></app-photo-gallery>

      <div class="content-grid">
        <div class="main-copy surface-card">
          <span class="tag">{{ item.category }}</span>
          <h2>Le programme de l’atelier</h2>
          <p class="lead">{{ item.longDescription || item.description }}</p>
        </div>

        <aside class="info-card surface-card">
          <h3>Détails</h3>
          <div class="info-list">
            <div class="info-row"><span class="info-label">Tranche d’âge</span><span class="info-value">{{ item.age || 'Tous âges' }}</span></div>
            <div class="info-row"><span class="info-label">Places</span><span class="info-value">{{ item.seats || '—' }}</span></div>
            <div class="info-row"><span class="info-label">Catégorie</span><span class="info-value">{{ item.category || '—' }}</span></div>
          </div>
          <button class="primary-btn" type="button" (click)="showSignup = true">S’inscrire à l’atelier</button>
        </aside>
      </div>
    </div>

    <div class="detail-page" *ngIf="!workshop && !store.loading()">
      <div class="page-top">
        <div>
          <p class="eyebrow">Atelier</p>
          <h1 class="page-title">Page introuvable</h1>
        </div>
        <button class="back-btn" type="button" (click)="goBack()"><span class="arrow" aria-hidden="true">←</span> Retour à la page précédente</button>
      </div>
      <div class="empty-state">Cet atelier n’existe pas ou n’est plus publié.</div>
    </div>

    <app-workshop-signup *ngIf="showSignup && workshop" [workshop]="workshop" (closed)="showSignup = false"></app-workshop-signup>
  `,
})
export class AtelierDetailComponent implements OnInit {
  readonly store = inject(SiteContentStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  showSignup = false;

  get workshop(): Workshop | undefined {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    return this.store.sections().workshops.find((item: any) => Number(item.id) === id);
  }

  get photos(): string[] {
    const item = this.workshop as any;
    if (!item) return [];
    const list = [item.image, item.cover, ...(Array.isArray(item.gallery) ? item.gallery : [])].filter(Boolean);
    return [...new Set(list)];
  }

  get backgroundImage(): string {
    return String((this.workshop as any)?.backgroundImage ?? '').trim();
  }

  ngOnInit(): void {
    this.store.load('public');
  }

  goBack(): void {
    goBackOr(this.location, this.router, '/ateliers');
  }
}
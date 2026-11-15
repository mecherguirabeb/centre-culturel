import { uniquePhotos } from '../../shared/media-photos';
import { CommonModule, Location } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ActivityItem } from '../../shared/models/workshop.model';
import { SiteContentStore } from '../../services/site-content.store';
import { PhotoGalleryComponent } from '../../shared/components/photo-gallery/photo-gallery.component';
import { goBackOr } from '../../shared/back-navigation';

@Component({
  selector: 'app-activite-detail',
  standalone: true,
  imports: [CommonModule, PhotoGalleryComponent],
  template: `
    <div class="detail-page" *ngIf="activity as item">
      <div class="page-top">
        <div>
          <p class="eyebrow">Activité</p>
          <h1 class="page-title">{{ item.title }}</h1>
          <p class="page-subtitle" *ngIf="item.subtitle">{{ item.subtitle }}</p>
        </div>
        <button class="back-btn" type="button" (click)="goBack()"><span class="arrow" aria-hidden="true">←</span> Retour à la page précédente</button>
      </div>

      <app-photo-gallery [photos]="photos" [title]="item.title"></app-photo-gallery>

      <div class="content-grid">
        <div class="main-copy surface-card">
          <span class="tag">Activité</span>
          <h2>Description</h2>
          <p class="lead">{{ item.description }}</p>
          <p>Cette activité propose un moment créatif, accessible et inspirant pour découvrir les techniques artistiques de manière simple, joyeuse et bienveillante.</p>
        </div>

        <aside class="info-card surface-card">
          <h3>Détails de l’activité</h3>
          <div class="info-list">
            <div class="info-row"><span class="info-label">Date</span><span class="info-value">{{ item.date || 'À confirmer' }}</span></div>
            <div class="info-row"><span class="info-label">Heure</span><span class="info-value">{{ item.time || '—' }}</span></div>
            <div class="info-row"><span class="info-label">Lieu</span><span class="info-value">{{ item.location || 'Dose d’art' }}</span></div>
            <div class="info-row"><span class="info-label">Formateur</span><span class="info-value">{{ item.trainer || 'Équipe Dose d’art' }}</span></div>
          </div>

          <div class="capacity-block">
            <div class="capacity-head">
              <span>Membres présents</span>
              <span>{{ item.participants || 0 }} / {{ item.capacity || 0 }}</span>
            </div>
            <div class="capacity-meter" [class.full]="fillPercent >= 100">
              <span [style.width.%]="fillPercent"></span>
            </div>
          </div>
        </aside>
      </div>
    </div>

    <div class="detail-page" *ngIf="!activity && !store.loading()">
      <div class="page-top">
        <div>
          <p class="eyebrow">Activité</p>
          <h1 class="page-title">Page introuvable</h1>
        </div>
        <button class="back-btn" type="button" (click)="goBack()"><span class="arrow" aria-hidden="true">←</span> Retour à la page précédente</button>
      </div>
      <div class="empty-state">Cette activité n’existe pas ou n’est plus publiée.</div>
    </div>
  `,
})
export class ActiviteDetailComponent implements OnInit {
  readonly store = inject(SiteContentStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  get activity(): ActivityItem | undefined {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    return this.store.sections().activities.find((item: any) => Number(item.id) === id);
  }

  private cachedActivity: any = null;
  private cachedPhotosList: string[] = [];

  get photos(): string[] {
    const item = this.activity;
    if (!item) return [];
    if (item === this.cachedActivity && this.cachedPhotosList.length) {
      return this.cachedPhotosList;
    }
    this.cachedActivity = item;
    this.cachedPhotosList = uniquePhotos(item);
    return this.cachedPhotosList;
  }

  get currentImageIndex(): number {
    const item = this.activity as any;
    if (!item || !item.gallery || !item.gallery.length) return 0;
    
    // Trouver l'index de l'image actuelle dans la galerie
    return item.gallery.findIndex((img: string) => img === item.image);
  }

  prevImage(): void {
    const item = this.activity as any;
    if (!item || !item.gallery || !item.gallery.length) return;
    
    // Calculer l'index précédent, en bouclant si nécessaire
    const prevIndex = (this.currentImageIndex - 1 + item.gallery.length) % item.gallery.length;
    
    // Mettre à jour l'image principale
    item.image = item.gallery[prevIndex];
  }

  nextImage(): void {
    const item = this.activity as any;
    if (!item || !item.gallery || !item.gallery.length) return;
    
    // Calculer l'index suivant, en bouclant si nécessaire
    const nextIndex = (this.currentImageIndex + 1) % item.gallery.length;
    
    // Mettre à jour l'image principale
    item.image = item.gallery[nextIndex];
  }

  selectImage(index: number): void {
    const item = this.activity as any;
    if (!item || !item.gallery || !item.gallery.length) return;
    
    // Mettre à jour l'image principale
    item.image = item.gallery[index];
  }

  get fillPercent(): number {
    const capacity = Number(this.activity?.capacity ?? 0);
    if (capacity <= 0) return 0;
    return Math.min(100, Math.round((Number(this.activity?.participants ?? 0) / capacity) * 100));
  }

  ngOnInit(): void {
    this.store.load('public');
  }

  goBack(): void {
    goBackOr(this.location, this.router, '/activites');
  }
}
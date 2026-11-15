import { CommonModule, Location } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventItem } from '../../shared/models/workshop.model';
import { SiteContentStore } from '../../services/site-content.store';
import { PhotoGalleryComponent } from '../../shared/components/photo-gallery/photo-gallery.component';
import { EventSignupComponent } from '../../shared/components/signup/event-signup.component';
import { goBackOr } from '../../shared/back-navigation';

@Component({
  selector: 'app-evenement-detail',
  standalone: true,
  imports: [CommonModule, PhotoGalleryComponent, EventSignupComponent],
  template: `
    <div class="detail-page" [class.has-backdrop]="!!backgroundImage" *ngIf="event as item">
      <div class="detail-backdrop" *ngIf="backgroundImage" aria-hidden="true">
        <img [src]="backgroundImage" alt="" />
      </div>
      <div class="page-top">
        <div>
          <p class="eyebrow">Événement</p>
          <h1 class="page-title">{{ item.title }}</h1>
          <p class="page-subtitle">{{ item.type }}<ng-container *ngIf="item.date"> · {{ item.date }}</ng-container></p>
        </div>
        <button class="back-btn" type="button" (click)="goBack()"><span class="arrow" aria-hidden="true">←</span> Retour à la page précédente</button>
      </div>

      <app-photo-gallery [photos]="photos" [title]="item.title"></app-photo-gallery>

      <div class="content-grid">
        <div class="main-copy surface-card">
          <span class="tag">{{ item.type || 'Événement' }}</span>
          <h2>À propos de ce rendez-vous</h2>
          <p class="lead">{{ item.description }}</p>
          <p>Un moment de partage ouvert à toutes et tous : venez découvrir, créer et célébrer la culture avec l’équipe de Dose d’art.</p>
        </div>

        <aside class="info-card surface-card">
          <h3>Informations pratiques</h3>
          <div class="info-list">
            <div class="info-row"><span class="info-label">Date</span><span class="info-value">{{ item.date || 'À confirmer' }}</span></div>
            <div class="info-row"><span class="info-label">Heure</span><span class="info-value">{{ item.time || '—' }}</span></div>
            <div class="info-row"><span class="info-label">Lieu</span><span class="info-value">{{ item.location || 'Dose d’art' }}</span></div>
            <div class="info-row"><span class="info-label">Animateur</span><span class="info-value">{{ item.trainer || 'Équipe Dose d’art' }}</span></div>
          </div>

          <div class="capacity-block">
            <div class="capacity-head">
              <span>Places restantes</span>
              <span>{{ remaining }} / {{ item.capacity || 0 }}</span>
            </div>
            <div class="capacity-meter" [class.full]="remaining === 0">
              <span [style.width.%]="fillPercent"></span>
            </div>
          </div>

          <button class="primary-btn gold" type="button" (click)="showSignup = true" [disabled]="remaining === 0">
            {{ remaining === 0 ? 'Événement complet' : 'Participer à l’événement' }}
          </button>
        </aside>
      </div>
    </div>

    <div class="detail-page" *ngIf="!event && !store.loading()">
      <div class="page-top">
        <div>
          <p class="eyebrow">Événement</p>
          <h1 class="page-title">Page introuvable</h1>
        </div>
        <button class="back-btn" type="button" (click)="goBack()"><span class="arrow" aria-hidden="true">←</span> Retour à la page précédente</button>
      </div>
      <div class="empty-state">Cet événement n’existe pas ou n’est plus publié.</div>
    </div>

    <app-event-signup *ngIf="showSignup && event" [event]="event" (closed)="showSignup = false"></app-event-signup>
  `,
})
export class EvenementDetailComponent implements OnInit {
  readonly store = inject(SiteContentStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  showSignup = false;

  get event(): EventItem | undefined {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const foundEvent = this.store.sections().events.find((item: any) => Number(item.id) === id);
    if (foundEvent) return foundEvent;

    // Si c'est une nouveauté affichée comme événement
    const foundNews = this.store.sections().news.find((item: any) => Number(item.id) === id);
    if (foundNews) {
      return {
        id: foundNews.id,
        title: foundNews.title,
        description: foundNews.summary || foundNews.description || '',
        date: foundNews.date || '',
        time: foundNews.time || '',
        type: 'Nouveauté',
        cover: foundNews.cover || foundNews.image || '',
        gallery: foundNews.gallery || (foundNews.cover || foundNews.image ? [foundNews.cover || foundNews.image] : []),
        location: foundNews.location || 'Dose d’art',
        trainer: foundNews.trainer || 'Équipe Dose d’art',
        capacity: foundNews.capacity || 50,
        participants: foundNews.participants || 0,
      } as any;
    }

    return undefined;
  }

  get photos(): string[] {
    const item = this.event as any;
    if (!item) return [];
    const list = [item.cover, ...(Array.isArray(item.gallery) ? item.gallery : [])].filter(Boolean);
    return [...new Set(list)];
  }

  get backgroundImage(): string {
    return String((this.event as any)?.backgroundImage ?? '').trim();
  }

  get remaining(): number {
    const item = this.event;
    if (!item) return 0;
    return Math.max(0, Number(item.capacity ?? 0) - Number(item.participants ?? 0));
  }

  get fillPercent(): number {
    const capacity = Number(this.event?.capacity ?? 0);
    if (capacity <= 0) return 0;
    return Math.min(100, Math.round((Number(this.event?.participants ?? 0) / capacity) * 100));
  }

  ngOnInit(): void {
    this.store.load('public');
  }

  goBack(): void {
    goBackOr(this.location, this.router, '/evenements');
  }
}
import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';

@Component({
  selector: 'app-photo-gallery',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="gallery" *ngIf="photos.length; else noPhoto">
      <figure class="gallery-main" (touchstart)="onTouchStart($event)" (touchend)="onTouchEnd($event)">
        <img
          *ngIf="!isBroken(active); else mainFallback"
          [src]="photos[active]"
          [alt]="title + ' — photo ' + (active + 1)"
          (error)="markBroken(active)"
          (click)="openLightbox()"
        />
        <ng-template #mainFallback>
          <div class="gallery-fallback">✦</div>
        </ng-template>

        <button type="button" class="zoom-btn" (click)="openLightbox()" aria-label="Agrandir la photo">⤢</button>

        <!-- Boutons de navigation gauche / droite -->
        <div class="gallery-nav" *ngIf="photos.length > 1">
          <button
            type="button"
            class="gallery-nav-btn prev"
            (click)="step(-1, $event)"
            aria-label="Photo précédente"
          >
            &#10094;
          </button>
          <button
            type="button"
            class="gallery-nav-btn next"
            (click)="step(1, $event)"
            aria-label="Photo suivante"
          >
            &#10095;
          </button>
        </div>

        <figcaption class="gallery-counter" *ngIf="photos.length > 1">{{ active + 1 }} / {{ photos.length }}</figcaption>
      </figure>

      <!-- Miniatures avec boutons de défilement horizontal -->
      <div class="thumbs-wrapper" *ngIf="photos.length > 1">
        <button
          type="button"
          class="thumb-scroll-btn prev"
          (click)="scrollThumbs(-1, $event)"
          aria-label="Faire défiler les miniatures à gauche"
        >
          &#10094;
        </button>

        <div class="gallery-thumbs" #thumbsTrack>
          <button
            type="button"
            class="thumb"
            *ngFor="let photo of photos; let i = index"
            [class.active]="i === active"
            (click)="select(i)"
            [attr.aria-label]="'Voir la photo ' + (i + 1)"
            [attr.aria-current]="i === active ? 'true' : null"
          >
            <img *ngIf="!isBroken(i); else thumbFallback" [src]="photo" [alt]="title + ' — miniature ' + (i + 1)" (error)="markBroken(i)" />
            <ng-template #thumbFallback><span class="thumb-fallback">✦</span></ng-template>
          </button>
        </div>

        <button
          type="button"
          class="thumb-scroll-btn next"
          (click)="scrollThumbs(1, $event)"
          aria-label="Faire défiler les miniatures à droite"
        >
          &#10095;
        </button>
      </div>
    </div>

    <ng-template #noPhoto>
      <div class="gallery-empty">
        <span aria-hidden="true">✦</span>
        <p>Les photos de {{ title }} arrivent bientôt.</p>
      </div>
    </ng-template>

    <div class="lightbox" *ngIf="lightboxOpen" (click)="closeLightbox()" role="dialog" aria-modal="true" [attr.aria-label]="title + ' — galerie photo'">
      <div class="lightbox-stage" (click)="$event.stopPropagation()">
        <button type="button" class="lightbox-close" (click)="closeLightbox()" aria-label="Fermer la galerie">×</button>
        <button type="button" class="lightbox-nav prev" *ngIf="photos.length > 1" (click)="step(-1, $event)" aria-label="Photo précédente">&#10094;</button>
        <img [src]="photos[active]" [alt]="title + ' — photo ' + (active + 1)" />
        <button type="button" class="lightbox-nav next" *ngIf="photos.length > 1" (click)="step(1, $event)" aria-label="Photo suivante">&#10095;</button>
        <p class="lightbox-caption">{{ title }} · {{ active + 1 }} / {{ photos.length }}</p>
      </div>
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      .gallery-main {
        position: relative;
        margin: 0;
        overflow: hidden;
        border-radius: 10px 34px 10px 34px;
        border: 1px solid var(--line, rgba(18,49,47,.14));
        box-shadow: 0 24px 60px rgba(13,42,40,.18);
        background: var(--mist, #e9f2ef);
        user-select: none;
      }
      .gallery-main img {
        width: 100%;
        height: clamp(280px, 46vw, 500px);
        object-fit: cover;
        cursor: zoom-in;
        transition: transform .8s var(--ease, ease);
        display: block;
      }
      .gallery-main:hover img { transform: scale(1.02); }

      /* Boutons de navigation sur l'image principale */
      .gallery-nav {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0 16px;
        pointer-events: none;
        z-index: 5;
      }
      .gallery-nav-btn {
        pointer-events: auto;
        width: 48px;
        height: 48px;
        display: grid;
        place-items: center;
        border: 2px solid rgba(255, 255, 255, 0.45);
        border-radius: 50%;
        background: rgba(13, 56, 53, 0.82);
        color: #fffdf7;
        font-size: 1.6rem;
        cursor: pointer;
        backdrop-filter: blur(8px);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
        transition: background-color .2s ease, transform .2s ease, border-color .2s ease;
      }
      .gallery-nav-btn:hover {
        background: var(--gold, #d6b25e);
        color: #0d3835;
        border-color: #fff;
        transform: scale(1.1);
      }
      .gallery-nav-btn:active {
        transform: scale(0.95);
      }

      .gallery-fallback { display: grid; place-items: center; height: clamp(280px, 46vw, 500px); color: var(--teal, #2f8782); font-size: 3rem; background: linear-gradient(140deg, #e9f2ef, #f8efd3); }
      .zoom-btn { position: absolute; top: 14px; right: 14px; z-index: 6; width: 42px; height: 42px; display: grid; place-items: center; border: none; border-radius: 50%; background: rgba(13,56,53,.75); color: #fffdf7; font-size: 1.25rem; cursor: pointer; backdrop-filter: blur(6px); transition: background-color .2s ease, transform .2s ease; }
      .zoom-btn:hover { background: var(--amber, #e3a425); color: var(--teal-ink, #0d3835); transform: scale(1.06); }
      .gallery-counter { position: absolute; left: 14px; bottom: 14px; z-index: 6; margin: 0; padding: 5px 14px; border-radius: 999px; background: rgba(13,56,53,.75); color: #fffdf7; font-size: .82rem; font-weight: 800; backdrop-filter: blur(6px); }

      /* Miniatures */
      .thumbs-wrapper {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 14px;
      }
      .thumb-scroll-btn {
        flex: 0 0 auto;
        width: 36px;
        height: 36px;
        display: grid;
        place-items: center;
        border: none;
        border-radius: 50%;
        background: var(--teal-deep, #1f5e5a);
        color: #fff;
        font-size: 1.2rem;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(31, 94, 90, 0.25);
        transition: background .2s, transform .2s;
      }
      .thumb-scroll-btn:hover {
        background: var(--gold, #d6b25e);
        color: #0d3835;
        transform: scale(1.08);
      }
      .gallery-thumbs {
        flex: 1 1 auto;
        display: flex;
        gap: 12px;
        overflow-x: auto;
        scroll-behavior: smooth;
        padding: 4px 2px 10px;
        scrollbar-width: thin;
      }
      .thumb {
        flex: 0 0 auto;
        width: 96px;
        height: 76px;
        padding: 0;
        overflow: hidden;
        border: 2.5px solid transparent;
        border-radius: 14px 5px 14px 5px;
        background: var(--mist, #e9f2ef);
        cursor: pointer;
        transition: border-color .2s ease, transform .25s var(--ease, ease), box-shadow .25s ease;
      }
      .thumb img { width: 100%; height: 100%; object-fit: cover; }
      .thumb:hover { transform: translateY(-3px); }
      .thumb.active { border-color: var(--amber, #e3a425); box-shadow: 0 10px 22px rgba(227,164,37,.35); transform: translateY(-2px); }
      .thumb-fallback { display: grid; place-items: center; width: 100%; height: 100%; color: var(--teal, #2f8782); }

      .gallery-empty { display: grid; place-items: center; gap: 8px; padding: 70px 20px; text-align: center; color: var(--muted, #4c6562); background: var(--surface, rgba(255,253,248,.86)); border: 1.5px dashed rgba(47,135,130,.4); border-radius: 10px 34px 10px 34px; }
      .gallery-empty span { font-size: 2.4rem; color: var(--gold, #d6b25e); }

      /* Lightbox plein écran */
      .lightbox { position: fixed; inset: 0; z-index: 1400; display: grid; place-items: center; padding: 22px; background: rgba(8,26,25,.92); backdrop-filter: blur(10px); animation: lb-fade .25s ease; }
      .lightbox-stage { position: relative; max-width: min(1100px, 100%); }
      .lightbox-stage img { max-width: 100%; max-height: 82vh; object-fit: contain; border-radius: 14px; box-shadow: 0 40px 100px rgba(0,0,0,.5); animation: lb-pop .3s var(--ease, ease); }
      .lightbox-close { position: absolute; top: -18px; right: -14px; z-index: 2; width: 44px; height: 44px; display: grid; place-items: center; border: none; border-radius: 50%; background: #fffdf7; color: #12312f; font-size: 1.6rem; cursor: pointer; transition: transform .25s ease; }
      .lightbox-close:hover { transform: rotate(90deg); }
      .lightbox-nav { position: absolute; top: 50%; translate: 0 -50%; width: 52px; height: 52px; display: grid; place-items: center; border: none; border-radius: 50%; background: rgba(255,253,247,.95); color: #12312f; font-size: 1.8rem; line-height: 1; cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,.4); transition: background-color .2s ease, transform .2s ease; }
      .lightbox-nav:hover { background: var(--gold, #d6b25e); transform: scale(1.1); }
      .lightbox-nav.prev { left: -18px; }
      .lightbox-nav.next { right: -18px; }
      .lightbox-caption { margin: 14px 0 0; text-align: center; color: #e8f4f2; font-weight: 700; font-size: .95rem; }

      @keyframes lb-fade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes lb-pop { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: none; } }
      @media (max-width: 640px) {
        .gallery-nav { padding: 0 8px; }
        .gallery-nav-btn { width: 42px; height: 42px; font-size: 1.4rem; }
        .lightbox-nav.prev { left: 6px; }
        .lightbox-nav.next { right: 6px; }
        .lightbox-close { top: 6px; right: 6px; }
      }
    `
  ],
})
export class PhotoGalleryComponent implements OnChanges {
  @Input() photos: string[] = [];
  @Input() title = '';

  @ViewChild('thumbsTrack') thumbsTrack?: ElementRef<HTMLDivElement>;

  active = 0;
  lightboxOpen = false;
  private broken = new Set<number>();
  private touchStartX = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['photos']) {
      const prev = changes['photos'].previousValue;
      const curr = changes['photos'].currentValue;
      const isSame =
        Array.isArray(prev) &&
        Array.isArray(curr) &&
        prev.length === curr.length &&
        prev.every((url: string, idx: number) => url === curr[idx]);

      if (!isSame) {
        this.active = 0;
        this.broken.clear();
        if (this.lightboxOpen && !this.photos.length) {
          this.closeLightbox();
        }
      }
    }
  }

  select(index: number): void {
    this.active = index;
    this.scrollThumbIntoView();
  }

  step(delta: number, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    if (!this.photos.length) return;
    this.active = (this.active + delta + this.photos.length) % this.photos.length;
    this.scrollThumbIntoView();
  }

  scrollThumbs(direction: number, event?: Event): void {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    if (this.thumbsTrack?.nativeElement) {
      this.thumbsTrack.nativeElement.scrollBy({ left: direction * 180, behavior: 'smooth' });
    }
  }

  private scrollThumbIntoView(): void {
    if (typeof setTimeout !== 'undefined') {
      setTimeout(() => {
        const activeEl = this.thumbsTrack?.nativeElement.querySelector('.thumb.active');
        activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }, 50);
    }
  }

  onTouchStart(e: TouchEvent): void {
    const target = e.target as HTMLElement;
    if (target?.closest('.gallery-nav-btn') || target?.closest('.zoom-btn') || target?.closest('.thumb-scroll-btn')) {
      return;
    }
    this.touchStartX = e.changedTouches[0].screenX;
  }

  onTouchEnd(e: TouchEvent): void {
    const target = e.target as HTMLElement;
    if (target?.closest('.gallery-nav-btn') || target?.closest('.zoom-btn') || target?.closest('.thumb-scroll-btn')) {
      return;
    }
    const diff = e.changedTouches[0].screenX - this.touchStartX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) this.step(-1);
      else this.step(1);
    }
  }

  isBroken(index: number): boolean {
    return this.broken.has(index);
  }

  markBroken(index: number): void {
    this.broken.add(index);
  }

  openLightbox(): void {
    if (!this.photos.length || this.isBroken(this.active)) return;
    this.lightboxOpen = true;
    document.body.style.overflow = 'hidden';
  }

  closeLightbox(): void {
    this.lightboxOpen = false;
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.lightboxOpen) this.closeLightbox();
    if (event.key === 'ArrowLeft') this.step(-1);
    if (event.key === 'ArrowRight') this.step(1);
  }
}

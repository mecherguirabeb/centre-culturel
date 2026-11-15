import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../api-url';
import { SiteContentStore } from '../../services/site-content.store';
import { WorkshopSignupComponent } from '../../shared/components/signup/workshop-signup.component';

import { toAbsoluteMedia } from '../../media-url';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink, WorkshopSignupComponent],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.css'],
})
export class LandingComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly store = inject(SiteContentStore);
  private readonly zone = inject(NgZone);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  title = 'Dose d’art';
  subtitle = 'Espace culturel et créatif';
  stats: Array<{ value: string; label: string }> = [];

  /** Mots du titre du hero : chacun apparaît l’un après l’autre. */
  readonly heroWords = ['Des', 'ateliers', 'inspirants', 'pour', 'apprendre,', 'créer', 'et', 's’épanouir.'];

  readonly workshops = computed(() =>
    this.store.sections().workshops.map((workshop: any) => ({
      ...workshop,
      image: toAbsoluteMedia(workshop?.image || workshop?.gallery?.[0] || workshop?.cover || ''),
      gallery: Array.isArray(workshop?.gallery) ? workshop.gallery.map((img: string) => toAbsoluteMedia(img)) : []
    }))
  );

  readonly trainers = computed(() =>
    this.store.sections().trainers.map((trainer: any) => ({
      ...trainer,
      image: toAbsoluteMedia(trainer?.image || trainer?.gallery?.[0] || trainer?.cover || ''),
      gallery: Array.isArray(trainer?.gallery) ? trainer.gallery.map((img: string) => toAbsoluteMedia(img)) : []
    }))
  );
  get tickerNews() {
    return this.store.tickerNews();
  }

  private explicitWorkshop: any = null;

  get selectedWorkshop() {
    return this.explicitWorkshop ?? this.workshops()[0] ?? null;
  }

  set selectedWorkshop(workshop: any) {
    this.explicitWorkshop = workshop;
  }

  showSignupModal = false;

  /* ------------------------------------------------------------------ */
  /*  Animations                                                          */
  /* ------------------------------------------------------------------ */

  private intersectionObserver?: IntersectionObserver;
  private mutationObserver?: MutationObserver;
  private scrollFrame = 0;
  private pointerFrame = 0;
  private reducedMotion = false;

  onImgError(event: Event) {
    const img = event.target as HTMLImageElement;
    if (img && !img.dataset['fallback']) {
      img.dataset['fallback'] = 'true';
      img.src = 'assets/logo-dose-dart.jpeg';
    }
  }
  ngOnInit(): void {
    this.store.load('public');
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.setupReveal();

    // Les écouteurs tournent hors d’Angular : pas de détection de changements à chaque pixel.
    this.zone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.onScroll, { passive: true });
      this.onScroll();

      const finePointer = window.matchMedia('(pointer: fine)').matches;
      if (finePointer && !this.reducedMotion) {
        window.addEventListener('pointermove', this.onPointerMove, { passive: true });
      }
    });
  }

  ngOnDestroy(): void {
    this.intersectionObserver?.disconnect();
    this.mutationObserver?.disconnect();

    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.onScroll);
      window.removeEventListener('pointermove', this.onPointerMove);
      cancelAnimationFrame(this.scrollFrame);
      cancelAnimationFrame(this.pointerFrame);
    }
  }

  /** Révèle les blocs `.reveal` à l’entrée dans l’écran et lance les compteurs `.count`. */
  private setupReveal(): void {
    const root = this.host.nativeElement;

    if (this.reducedMotion || typeof IntersectionObserver === 'undefined') {
      root.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      return;
    }

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          const el = entry.target as HTMLElement;
          this.intersectionObserver?.unobserve(el);

          if (el.classList.contains('count')) {
            this.animateCount(el);
          } else {
            el.classList.add('in');
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    );

    const scan = () => {
      root.querySelectorAll<HTMLElement>('.reveal:not([data-seen]), .count:not([data-seen])').forEach((el) => {
        el.setAttribute('data-seen', '');
        this.intersectionObserver?.observe(el);
      });
    };

    scan();

    // Les listes arrivent après le chargement des données : on observe aussi les nouveaux éléments.
    this.mutationObserver = new MutationObserver(scan);
    this.mutationObserver.observe(root, { childList: true, subtree: true });
  }

  /** Fait défiler un nombre de 0 jusqu’à sa valeur, en gardant préfixe et suffixe (ex. « 120+ »). */
  private animateCount(el: HTMLElement): void {
    const raw = (el.textContent ?? '').trim();
    const match = raw.match(/^(\D*)(\d+)(\D*)$/);

    if (!match) {
      return;
    }

    const [, prefix, digits, suffix] = match;
    const target = Number(digits);
    const duration = 1400;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;

      if (progress < 1) {
        requestAnimationFrame(tick);
      }
    };

    requestAnimationFrame(tick);
  }

  /** Met à jour la barre de progression en haut de page. */
  private readonly onScroll = (): void => {
    if (this.scrollFrame) {
      return;
    }

    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      this.host.nativeElement.style.setProperty('--progress', String(progress));
    });
  };

  /** Décale légèrement l’étoile et l’arche selon la position de la souris (effet de profondeur). */
  private readonly onPointerMove = (event: PointerEvent): void => {
    if (this.pointerFrame) {
      return;
    }

    this.pointerFrame = requestAnimationFrame(() => {
      this.pointerFrame = 0;
      const x = (event.clientX / window.innerWidth - 0.5) * 2;
      const y = (event.clientY / window.innerHeight - 0.5) * 2;
      const style = this.host.nativeElement.style;
      style.setProperty('--mx', x.toFixed(3));
      style.setProperty('--my', y.toFixed(3));
    });
  };

  /* ------------------------------------------------------------------ */
  /*  Données                                                             */
  /* ------------------------------------------------------------------ */

  /** Cartes d’activités : une photo de galerie sert de couverture, comme pour les ateliers. */
  readonly activityCards = computed(() =>
    this.sortUpcoming(this.store.sections().activities).map((activity: any) => ({
      ...activity,
      cover: toAbsoluteMedia(activity?.cover || activity?.gallery?.[0] || activity?.image || ''),
      gallery: Array.isArray(activity?.gallery) ? activity.gallery.map((img: string) => toAbsoluteMedia(img)) : [],
      meta: this.metaLine(activity),
    })),
  );

  readonly eventCards = computed(() => {
    const rawEvents = this.store.sections().events;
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
        cover: toAbsoluteMedia(news.cover || news.image || news.gallery?.[0] || ''),
        gallery: Array.isArray(news.gallery)
          ? news.gallery.map((img: string) => toAbsoluteMedia(img))
          : (news.cover || news.image ? [toAbsoluteMedia(news.cover || news.image)] : []),
        isNews: true,
      }));

    const all = [...rawEvents, ...newsAsEvents];

    return this.sortUpcoming(all).map((event: any) => ({
      ...event,
      cover: toAbsoluteMedia(event?.cover || event?.gallery?.[0] || event?.image || ''),
      gallery: Array.isArray(event?.gallery) ? event.gallery.map((img: string) => toAbsoluteMedia(img)) : [],
      meta: this.metaLine(event),
      day: this.dayOf(event?.date),
      monthLabel: this.monthOf(event?.date),
    }));
  });

  /** Les nouveautés n’ont pas d’image : cartes texte, de la plus récente à la plus ancienne. */
  readonly newsCards = computed(() =>
    [...this.store.sections().news].sort((a: any, b: any) => this.timeOf(b?.date) - this.timeOf(a?.date)).map((news: any) => ({
      ...news,
      cover: news?.cover || news?.gallery?.[0] || news?.image || ''
    })),
  );

  /* ------------------------------------------------------------------ */
  /*  Inscription                                                         */
  /* ------------------------------------------------------------------ */

  openWorkshop(workshop: any) {
    this.selectedWorkshop = workshop;
    this.showSignupModal = true;
  }

  closeSignup() {
    this.showSignupModal = false;
  }

  /* ------------------------------------------------------------------ */
  /*  Utilitaires de dates                                                */
  /* ------------------------------------------------------------------ */

  /** Garde les rendez-vous à venir et les éléments sans date lisible, triés du plus proche au plus lointain. */
  private sortUpcoming<T extends { date?: string }>(items: T[]): T[] {
    const now = Date.now();
    return items
      .filter((item) => {
        const time = this.toDate(String(item?.date ?? '')).getTime();
        return Number.isNaN(time) || time >= now;
      })
      .sort((a, b) => this.rank(a) - this.rank(b));
  }

  private rank(item: { date?: string }): number {
    const time = this.toDate(String(item?.date ?? '')).getTime();
    return Number.isNaN(time) ? Number.MAX_SAFE_INTEGER : time;
  }

  private timeOf(dateText: unknown): number {
    const time = this.toDate(String(dateText ?? '')).getTime();
    return Number.isNaN(time) ? 0 : time;
  }

  private metaLine(item: any): string {
    return [item?.date, item?.time, item?.location].filter(Boolean).join(' • ');
  }

  private dayOf(dateText: unknown): string {
    const date = this.toDate(String(dateText ?? ''));
    return Number.isNaN(date.getTime()) ? '—' : String(date.getDate()).padStart(2, '0');
  }

  private monthOf(dateText: unknown): string {
    const date = this.toDate(String(dateText ?? ''));
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '');
  }

  private toDate(dateText: string) {
    const text = dateText.trim();
    const numericMatch = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);

    if (numericMatch) {
      const [, day, month, year] = numericMatch;
      return new Date(Number(year), Number(month) - 1, Number(day));
    }

    const frMatch = text.match(/(?:Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)\s+(\d{1,2})\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|août|septembre|octobre|novembre|decembre)\s*(\d{4})?/i);

    if (frMatch) {
      const [, day, monthName, yearText] = frMatch;
      const year = yearText ? Number(yearText) : new Date().getFullYear();
      const monthMap: Record<string, number> = {
        janvier: 0,
        fevrier: 1,
        mars: 2,
        avril: 3,
        mai: 4,
        juin: 5,
        juillet: 6,
        aout: 7,
        août: 7,
        septembre: 8,
        octobre: 9,
        novembre: 10,
        decembre: 11,
        décembre: 11,
      };
      return new Date(year, monthMap[monthName.toLowerCase()], Number(day));
    }

    const parsed = Date.parse(text);
    return Number.isNaN(parsed) ? new Date(NaN) : new Date(parsed);
  }
}

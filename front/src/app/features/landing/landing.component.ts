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
import { statsData } from '../../shared/data/mock-data';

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
  stats: Array<{ value: string; label: string }> = [...statsData];

  /** Mots du titre du hero : séparation nette et typographie artistique */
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
  /*  Gestion du défilement & Animations sans latence                    */
  /* ------------------------------------------------------------------ */

  private intersectionObserver?: IntersectionObserver;
  private mutationObserver?: MutationObserver;
  private scrollFrame = 0;
  private pointerFrame = 0;
  private progressBarEl?: HTMLElement | null;
  private scrollListenerAttached = false;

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

    this.progressBarEl = this.host.nativeElement.querySelector('.scroll-progress');
    this.setupReveal();

    // Exécution hors d'Angular pour libérer la boucle de détection
    this.zone.runOutsideAngular(() => {
      // Si le navigateur ne gère pas nativement animation-timeline: scroll()
      const supportsCssScroll =
        typeof CSS !== 'undefined' &&
        CSS.supports &&
        CSS.supports('animation-timeline', 'scroll()');

      if (!supportsCssScroll) {
        window.addEventListener('scroll', this.onScroll, { passive: true });
        this.scrollListenerAttached = true;
        this.onScroll();
      }

      const isDesktop = window.matchMedia('(pointer: fine) and (min-width: 901px)').matches;
      if (isDesktop) {
        window.addEventListener('pointermove', this.onPointerMove, { passive: true });
      }
    });
  }

  ngOnDestroy(): void {
    this.intersectionObserver?.disconnect();
    this.mutationObserver?.disconnect();

    if (typeof window !== 'undefined') {
      if (this.scrollListenerAttached) {
        window.removeEventListener('scroll', this.onScroll);
      }
      window.removeEventListener('pointermove', this.onPointerMove);
      cancelAnimationFrame(this.scrollFrame);
      cancelAnimationFrame(this.pointerFrame);
    }
  }

  /** Révélation douce et légère : immédiate sur mobile pour éviter tout lag au scroll */
  private setupReveal(): void {
    const root = this.host.nativeElement;
    const isMobile = window.innerWidth <= 900;

    // Sur mobile, tout le contenu est rendu directement visible : aucun freeze au scroll !
    if (isMobile || typeof IntersectionObserver === 'undefined') {
      root.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      return;
    }

    // Sur desktop grand écran, simple fade progressif sans saut de position
    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.add('in');
            this.intersectionObserver?.unobserve(el);
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px 50px 0px' },
    );

    const scan = () => {
      root.querySelectorAll<HTMLElement>('.reveal:not([data-seen])').forEach((el) => {
        el.setAttribute('data-seen', '');
        this.intersectionObserver?.observe(el);
      });
    };

    scan();
    this.mutationObserver = new MutationObserver(scan);
    this.mutationObserver.observe(root, { childList: true, subtree: true });
  }

  /** Mise à jour directe de la barre de progression en cas de navigateur sans CSS scroll-timeline */
  private readonly onScroll = (): void => {
    if (this.scrollFrame || !this.progressBarEl) {
      return;
    }

    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (this.progressBarEl) {
        this.progressBarEl.style.transform = `scaleX(${progress})`;
      }
    });
  };

  /** Parallaxe légère réservée au bureau avec souris fine */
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
    const newsAsEvents = this.store.sections().news.map((news: any) => ({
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

  private sortUpcoming<T extends { date?: string }>(items: T[]): T[] {
    if (!items || items.length === 0) return [];
    const now = Date.now();
    const upcoming = items
      .filter((item) => {
        const time = this.toDate(String(item?.date ?? '')).getTime();
        return Number.isNaN(time) || time >= now;
      })
      .sort((a, b) => this.rank(a) - this.rank(b));

    if (upcoming.length === 0) {
      return [...items].sort((a, b) => this.rank(b) - this.rank(a));
    }
    return upcoming;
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
    if (!dateText) return new Date(NaN);
    const text = String(dateText).trim();

    // Format YYYY-MM-DD
    const isoMatch = text.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})$/);
    if (isoMatch) {
      const [, year, month, day] = isoMatch;
      return new Date(Number(year), Number(month) - 1, Number(day));
    }

    // Format DD/MM/YYYY ou DD-MM-YYYY
    const numericMatch = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (numericMatch) {
      const [, day, month, year] = numericMatch;
      return new Date(Number(year), Number(month) - 1, Number(day));
    }

    const frMatch = text.match(/(?:Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)?\s*(\d{1,2})\s+(janvier|fevrier|février|mars|avril|mai|juin|juillet|aout|août|septembre|octobre|novembre|decembre|décembre)\s*(\d{4})?/i);

    if (frMatch) {
      const [, day, monthName, yearText] = frMatch;
      const year = yearText ? Number(yearText) : new Date().getFullYear();
      const monthMap: Record<string, number> = {
        janvier: 0,
        fevrier: 1,
        février: 1,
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
      return new Date(year, monthMap[monthName.toLowerCase()] ?? 0, Number(day));
    }

    const parsed = Date.parse(text);
    return Number.isNaN(parsed) ? new Date(NaN) : new Date(parsed);
  }
}

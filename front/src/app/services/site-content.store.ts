import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, type Observable } from 'rxjs';
import { API_URL } from '../api-url';
import { toAbsoluteMedia, toServerMedia } from '../media-url';
import { AuthService } from './auth.service';
import {
  activitiesData,
  eventData,
  newsData,
  trainerData,
  workshopData,
} from '../shared/data/mock-data';

export type ContentSection = 'workshops' | 'activities' | 'events' | 'trainers' | 'news' | 'members';

export const CONTENT_SECTIONS: ContentSection[] = [
  'workshops',
  'activities',
  'events',
  'trainers',
  'news',
  'members',
];

export type SectionData = Record<ContentSection, any[]>;

const emptySections = (): SectionData => ({
  workshops: [],
  activities: [],
  events: [],
  trainers: [],
  news: [],
  members: [],
});

const defaultSections = (): SectionData => {
  const transform = (item: any) => ({
    ...item,
    image: item.image ? toAbsoluteMedia(item.image) : item.image,
    cover: item.cover ? toAbsoluteMedia(item.cover) : item.cover,
    backgroundImage: item.backgroundImage ? toAbsoluteMedia(item.backgroundImage) : item.backgroundImage,
    gallery: Array.isArray(item.gallery) ? item.gallery.map((g: string) => toAbsoluteMedia(g)) : item.gallery,
  });

  return {
    workshops: workshopData.map(transform),
    activities: activitiesData.map(transform),
    events: eventData.map(transform),
    trainers: trainerData.map(transform),
    news: newsData.map(transform),
    members: [],
  };
};

const defaultTicker = (): any[] => [
  {
    badge: 'NOUVEAU',
    title: 'hi',
    summary: 'hi',
    featuredInTicker: true,
  },
];

const CACHE_KEY = 'dose_site_content_cache_v3';
const TICKER_KEY = 'dose_site_ticker_cache_v3';

function getStoredSections(): SectionData {
  if (typeof window === 'undefined') return defaultSections();
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const hasContent = CONTENT_SECTIONS.some(
          (sec) => Array.isArray(parsed[sec]) && parsed[sec].length > 0,
        );
        if (hasContent) {
          return parsed;
        }
      }
    }
  } catch {
    // ignore
  }
  return defaultSections();
}

function getStoredTicker(): any[] {
  if (typeof window === 'undefined') return defaultTicker();
  try {
    const raw = localStorage.getItem(TICKER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return defaultTicker();
}

@Injectable({ providedIn: 'root' })
export class SiteContentStore {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private mode: 'public' | 'admin' | null = null;
  private inFlight: Promise<void> | null = null;
  private inFlightMode: 'public' | 'admin' | null = null;

  private readonly channel: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('dose-content-sync') : null;

  private readonly sectionsState = signal<SectionData>(getStoredSections());
  private readonly tickerState = signal<any[]>(getStoredTicker());
  private readonly loadingState = signal(false);
  private readonly savingState = signal(false);
  private readonly errorState = signal('');
  private readonly savedAtState = signal(0);

  readonly sections = this.sectionsState.asReadonly();
  readonly tickerNews = this.tickerState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly savedAt = this.savedAtState.asReadonly();

  readonly counts = computed(() => {
    const data = this.sectionsState();
    return {
      workshops: data.workshops.length,
      activities: data.activities.length,
      events: data.events.length,
      trainers: data.trainers.length,
      members: data.members.length,
      featured: data.news.filter((item) => item.featuredInTicker).length,
    };
  });

  constructor() {
    if (this.channel) {
      this.channel.onmessage = () => {
        if (this.mode) {
          void this.reload();
        }
      };
    }
  }

  load(mode: 'public' | 'admin') {
    this.mode = mode;
    return this.fetch();
  }

  reload() {
    this.mode = this.auth.isAuthenticated ? 'admin' : 'public';
    return this.fetch();
  }

  async create(section: ContentSection, payload: any) {
    const body = toServerMedia(payload);
    return this.mutate(() => this.http.post(`${API_URL}/admin/content/${section}`, body));
  }

  async update(section: ContentSection, id: number, payload: any) {
    const body = toServerMedia(payload);
    return this.mutate(() => this.http.patch(`${API_URL}/admin/content/${section}/${id}`, body));
  }

  async resetAll() {
    return this.mutate(() => this.http.post(`${API_URL}/admin/content/reset-all`, {}));
  }
  async remove(section: ContentSection, id: number) {
    return this.mutate(() => this.http.delete(`${API_URL}/admin/content/${section}/${id}`));
  }

  /** Envoie la photo au serveur média et rend l’URL directement affichable. */
  async uploadImage(file: File): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    const result = await firstValueFrom<{ url?: string }>(
      this.http.post<{ url?: string }>(`${API_URL}/media`, form)
    );
    return toAbsoluteMedia(result?.url ?? '');
  }

  private async mutate(call: () => Observable<any>) {
    this.savingState.set(true);
    this.errorState.set('');
    try {
      const result = await firstValueFrom(call());
      await this.fetch();
      this.savedAtState.set(Date.now());
      this.channel?.postMessage({ type: 'changed' });
      return result;
    } catch (error) {
      await this.fetch();
      this.errorState.set(this.describeError(error));
      throw error;
    } finally {
      this.savingState.set(false);
    }
  }

  private fetch(): Promise<void> {
    if (this.inFlight && this.inFlightMode === this.mode) {
      return this.inFlight;
    }
    const requestedMode = this.mode;
    this.inFlightMode = requestedMode;
    this.inFlight = this.runFetch(requestedMode).finally(() => {
      if (this.inFlightMode === requestedMode) {
        this.inFlight = null;
        this.inFlightMode = null;
      }
    });
    return this.inFlight;
  }

  private async runFetch(targetMode: 'public' | 'admin' | null) {
    this.loadingState.set(true);
    this.errorState.set('');
    const url = targetMode === 'admin' ? `${API_URL}/admin/content` : `${API_URL}/public/site`;
    try {
      const data = await firstValueFrom<any>(this.http.get<any>(url, { params: { t: Date.now() } }));
      const normalized = this.normalize(data);
      const ticker = this.buildTicker(data);

      const hasContent = CONTENT_SECTIONS.some((sec) => normalized[sec]?.length > 0);
      if (hasContent || targetMode === 'admin') {
        this.sectionsState.set(normalized);
        this.tickerState.set(ticker);

        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(normalized));
            localStorage.setItem(TICKER_KEY, JSON.stringify(ticker));
          } catch {
            // ignore quota errors
          }
        }
      }
    } catch (error) {
      this.errorState.set(this.describeError(error));
      if (targetMode === 'admin' && error instanceof HttpErrorResponse && error.status === 401) {
        this.auth.expireSession();
      }
    } finally {
      this.loadingState.set(false);
    }
  }

  private normalize(data: any): SectionData {
    const base = emptySections();
    
    // Fonction pour transformer uniquement les champs d'images
    const transformImages = (item: any) => {
      if (item) {
        const result = {...item};
        if (item.image) result.image = toAbsoluteMedia(item.image);
        if (item.cover) result.cover = toAbsoluteMedia(item.cover);
        if (item.backgroundImage) result.backgroundImage = toAbsoluteMedia(item.backgroundImage);
        if (item.gallery && Array.isArray(item.gallery)) {
          result.gallery = item.gallery.map((img: string) => toAbsoluteMedia(img));
        }
        return result;
      }
      return item;
    };
    
    for (const section of CONTENT_SECTIONS) {
      base[section] = Array.isArray(data?.[section]) 
        ? data[section].map(transformImages)
        : [];
    }
    return base;
  }

  private buildTicker(data: any): any[] {
    if (Array.isArray(data?.tickerNews) && data.tickerNews.length) {
      return data.tickerNews.map((item: any) => ({
        title: item.title,
        badge: item.badge ?? 'NOUVEAU',
        summary: item.summary ?? '',
        featuredInTicker: Boolean(item.featuredInTicker),
      }));
    }
    const news = Array.isArray(data?.news) ? data.news : [];
    const featured = news.filter((item: any) => item.featuredInTicker);
    return (featured.length ? featured : news.slice(0, 3)).map((item: any) => ({
      title: item.title,
      badge: item.badge ?? 'NOUVEAU',
      summary: item.summary ?? '',
      featuredInTicker: Boolean(item.featuredInTicker),
    }));
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Session expirée. Reconnectez-vous.';
      }
      const message = error.error?.message ?? error.error?.error?.message;
      return message ?? `Erreur serveur (${error.status})`;
    }
    return error instanceof Error ? error.message : 'Une erreur est survenue.';
  }
}

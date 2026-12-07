import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, type Observable } from 'rxjs';
import { API_URL } from '../api-url';
import { SiteContentStore } from './site-content.store';

export type MemberTarget = 'workshop' | 'event' | 'activity';
export type MemberScope = 'all' | MemberTarget;

export type Member = {
  id: number;
  target: MemberTarget;
  refId: number;
  refTitle: string;
  lastName: string;
  firstName: string;
  email: string;
  phone: string;
  parentName: string;
  address: string;
  age: number;
  gender: string;
  placeCount: number;
  notes: string;
  status: string;
  createdAt: string;
};

export type MemberGroup = {
  key: string;
  target: MemberTarget;
  refId: number;
  refTitle: string;
  members: Member[];
};

export type MemberPatch = Partial<Member> & { refId?: number };

export type MemberDestination = {
  key: string;
  target: MemberTarget;
  refId: number;
  label: string;
};

const MEMBERS_CACHE_KEY = 'dose_site_members_cache_v1';

function getStoredMembers(): Member[] {
  if (typeof window === 'undefined' || !localStorage.getItem('token')) {
    return [];
  }
  try {
    const raw = localStorage.getItem(MEMBERS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return [];
}

const targetLabel = (target: MemberTarget) =>
  target === 'workshop' ? 'Atelier' : target === 'event' ? 'Événement' : 'Activité';

export const isGirl = (gender?: string) => {
  const value = String(gender ?? '').trim().toLowerCase();
  return value === 'female' || value === 'fille' || value === 'f';
};

export const isBoy = (gender?: string) => {
  const value = String(gender ?? '').trim().toLowerCase();
  return value === 'male' || value === 'garçon' || value === 'garcon' || value === 'm';
};

const normalizeName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

@Injectable({ providedIn: 'root' })
export class SiteMembersStore {
  private readonly http = inject(HttpClient);
  private readonly content = inject(SiteContentStore);

  private readonly membersState = signal<Member[]>(getStoredMembers());
  private readonly loadingState = signal(false);
  private readonly savingState = signal(false);
  private readonly errorState = signal('');
  private readonly loadedState = signal(false);
  private readonly scopeState = signal<MemberScope>('all');
  private readonly refFilterState = signal<string | null>(null);
  private readonly searchState = signal('');
  private inFlightLoad: Promise<void> | null = null;

  readonly members = this.membersState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly scope = this.scopeState.asReadonly();
  readonly refFilter = this.refFilterState.asReadonly();
  readonly search = this.searchState.asReadonly();

  private readonly searched = computed(() => {
    const term = normalizeName(this.searchState());
    const members = this.membersState();

    if (!term) {
      return members;
    }

    return members.filter((member) =>
      [`${member.firstName} ${member.lastName}`, `${member.lastName} ${member.firstName}`, member.firstName, member.lastName]
        .some((candidate) => normalizeName(candidate).includes(term)),
    );
  });

  readonly groups = computed<MemberGroup[]>(() => {
    const scope = this.scopeState();
    const refId = this.refFilterState();

    const buckets = new Map<string, MemberGroup>();
    for (const member of this.searched()) {
      if (scope !== 'all' && member.target !== scope) {
        continue;
      }

      if (refId !== null && `${member.target}:${member.refId}` !== refId) {
        continue;
      }

      const key = `${member.target}-${member.refId}`;
      const group = buckets.get(key);

      if (group) {
        group.members.push(member);
      } else {
        buckets.set(key, {
          key,
          target: member.target,
          refId: member.refId,
          refTitle: member.refTitle,
          members: [member],
        });
      }
    }

    return [...buckets.values()];
  });

  readonly totals = computed(() => {
    const members = this.searched();
    return {
      all: members.length,
      workshop: members.filter((member) => member.target === 'workshop').length,
      event: members.filter((member) => member.target === 'event').length,
      activity: members.filter((member) => member.target === 'activity').length,
      girls: members.filter((member) => isGirl(member.gender)).length,
      boys: members.filter((member) => isBoy(member.gender)).length,
    };
  });

  readonly destinations = computed<MemberDestination[]>(() => {
    const seen = new Map<string, MemberDestination>();

    const add = (target: MemberTarget, refId: number, title: string) => {
      const key = `${target}:${refId}`;
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          target,
          refId,
          label: `${targetLabel(target)} · ${title}`,
        });
      }
    };

    const sections = this.content.sections();
    sections.workshops.forEach((item) => add('workshop', Number(item.id), item.title ?? `Atelier ${item.id}`));
    sections.activities.forEach((item) => add('activity', Number(item.id), item.title ?? `Activité ${item.id}`));
    sections.events.forEach((item) => add('event', Number(item.id), item.title ?? `Événement ${item.id}`));
    this.membersState().forEach((item) => add(item.target, Number(item.refId), item.refTitle));

    return [...seen.values()];
  });

  setScope(scope: MemberScope) {
    this.scopeState.set(scope);
    this.refFilterState.set(null);
  }

  setRefFilter(key: string | null) {
    this.refFilterState.set(key);
  }

  setSearch(term: string) {
    this.searchState.set(term ?? '');
  }

  clear() {
    this.membersState.set([]);
    this.loadedState.set(false);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(MEMBERS_CACHE_KEY);
    }
  }

  async load(force = false) {
    if (this.loadedState() && !force) {
      return;
    }

    if (this.inFlightLoad) {
      return this.inFlightLoad;
    }

    this.inFlightLoad = this.runLoad().finally(() => {
      this.inFlightLoad = null;
    });
    return this.inFlightLoad;
  }

  private async runLoad() {
    const hasCached = this.membersState().length > 0;
    if (!hasCached) {
      this.loadingState.set(true);
    }
    this.errorState.set('');

    try {
      const rows = await firstValueFrom<Member[]>(
        this.http.get<Member[]>(`${API_URL}/admin/registrations`, { params: { target: 'all' } }),
      );
      const list = Array.isArray(rows) ? rows : [];
      this.membersState.set(list);
      this.loadedState.set(true);
      if (typeof window !== 'undefined' && localStorage.getItem('token')) {
        try {
          localStorage.setItem(MEMBERS_CACHE_KEY, JSON.stringify(list));
        } catch {
          // ignore quota errors
        }
      }
    } catch (error) {
      this.errorState.set(this.describeError(error));
    } finally {
      this.loadingState.set(false);
    }
  }

  async update(member: Member, patch: MemberPatch) {
    return this.mutate(
      () =>
        this.http.patch<Member>(
          `${API_URL}/admin/registrations/${member.target}/${member.id}`,
          patch,
        ),
      (current, updated) => {
        if (!updated || typeof updated !== 'object') return current;
        return current.map((item) =>
          item.target === member.target && item.id === member.id ? updated : item,
        );
      },
    );
  }

  async remove(member: Member) {
    return this.mutate(
      () =>
        this.http.delete<{ id: number }>(
          `${API_URL}/admin/registrations/${member.target}/${member.id}`,
        ),
      (current) =>
        current.filter(
          (item) => !(item.target === member.target && item.id === member.id),
        ),
    );
  }

  private async mutate(
    call: () => Observable<any>,
    applyLocally?: (current: Member[], result: any) => Member[],
  ) {
    this.savingState.set(true);
    this.errorState.set('');

    try {
      const result = await firstValueFrom(call());
      if (applyLocally) {
        const next = applyLocally(this.membersState(), result);
        this.membersState.set(next);
        if (typeof window !== 'undefined' && localStorage.getItem('token')) {
          try {
            localStorage.setItem(MEMBERS_CACHE_KEY, JSON.stringify(next));
          } catch {
            // ignore quota errors
          }
        }
        void this.load(true);
      } else {
        await this.load(true);
      }
      return result;
    } catch (error) {
      this.errorState.set(this.describeError(error));
      throw error;
    } finally {
      this.savingState.set(false);
    }
  }

  private describeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.message ?? `Erreur serveur (${error.status})`;
    }

    return error instanceof Error ? error.message : 'Une erreur est survenue.';
  }
}

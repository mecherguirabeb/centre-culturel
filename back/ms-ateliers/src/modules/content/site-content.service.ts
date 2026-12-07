import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ActivityRegistration } from '../../entities/activity-registration.entity.js';
import { EventRegistration } from '../../entities/event-registration.entity.js';
import { MediaFile } from '../../entities/media-file.entity.js';
import { SiteContentSection } from '../../entities/site-content-section.entity.js';
import { WorkshopRegistration } from '../../entities/workshop-registration.entity.js';
import { DEFAULT_SITE_CONTENT } from './site-content.defaults.js';
import type {
  ActivityRecord,
  EventRecord,
  ActivityRegistrationRecord,
  EventRegistrationRecord,
  MemberRecord,
  NewsRecord,
  PublicSitePayload,
  SiteContent,
  TrainerRecord,
  WorkshopRecord,
  WorkshopRegistrationRecord,
} from './site-content.types.js';

type IdCollectionKey =
  | 'workshops'
  | 'activities'
  | 'events'
  | 'trainers'
  | 'news'
  | 'members';

type PersistedSectionKey =
  | IdCollectionKey
  | 'workshopRegistrations'
  | 'eventRegistrations'
  | 'activityRegistrations';

@Injectable()
export class SiteContentService {
  private readonly dataPath = join(process.cwd(), 'storage', 'data', 'site-content.json');
  private content: SiteContent;

  constructor(
    @InjectDataSource() private readonly dataSource?: DataSource,
  ) {
    this.content = this.load();
  }

  async onModuleInit(): Promise<void> {
    if (!this.dataSource) {
      return;
    }

    const repository = this.dataSource.getRepository(SiteContentSection);
    const rows = await repository.find();
    const stored = new Map(rows.map((row) => [row.section, row.items]));

    if (!stored.size) {
      await this.writeSections(repository, Object.keys(this.content) as PersistedSectionKey[]);
      return;
    }

    this.content = {
      ...this.content,
      ...Object.fromEntries(
        (Object.keys(this.content) as PersistedSectionKey[]).map((key) => [key, stored.get(key) ?? this.content[key]]),
      ),
    };
    this.writeJsonFile();
  }

  getAll(): SiteContent {
    console.log('Appel de getAll dans SiteContentService');
    console.log('Contenu actuel:', this.content);
    const result = structuredClone(this.content);
    console.log('Résultat getAll:', result);
    return result;
  }

  getPublic(): PublicSitePayload {
    const tickerNews = (this.content.news || []).filter((item) => item.featuredInTicker);
    const tickerEvents = (this.content.events || [])
      .filter((item: any) => item.featuredInTicker)
      .map((item: any) => ({
        id: item.id,
        title: item.title,
        date: item.date || '',
        badge: item.type || 'ÉVÉNEMENT',
        summary: item.description ?? '',
        image: item.cover || '',
        featuredInTicker: true,
      }));
    const combinedTicker = [...tickerNews, ...tickerEvents];
    return {
      workshops: structuredClone(this.content.workshops),
      activities: structuredClone(this.content.activities),
      events: structuredClone(this.content.events),
      trainers: structuredClone(this.content.trainers),
      news: structuredClone(this.content.news),
      tickerNews: structuredClone(combinedTicker.length ? combinedTicker : this.content.news.slice(0, 3)),
    };
  }

  findWorkshop(id: number) {
    return this.content.workshops.find((item) => item.id === id);
  }

  findEvent(id: number) {
    return this.content.events.find((item) => item.id === id);
  }

  findActivity(id: number) {
    return this.content.activities.find((item) => item.id === id);
  }

  listWorkshops() {
    return this.content.workshops;
  }

  listEvents() {
    return this.content.events;
  }

  listActivities() {
    return this.content.activities;
  }

  createWorkshop(payload: Omit<WorkshopRecord, 'id'>) {
    return this.createItem('workshops', payload);
  }

  updateWorkshop(id: number, payload: Partial<WorkshopRecord>) {
    return this.updateItem('workshops', id, payload);
  }

  async resetAll(): Promise<SiteContent> {
    this.content = {
      workshops: [],
      activities: [],
      events: [],
      trainers: [],
      news: [],
      members: [],
      workshopRegistrations: [],
      eventRegistrations: [],
      activityRegistrations: [],
    };
    this.writeJsonFile();
    if (this.dataSource) {
      await Promise.all([
        this.writeSections(
          this.dataSource.getRepository(SiteContentSection),
          Object.keys(this.content) as PersistedSectionKey[],
        ),
        this.dataSource.getRepository(WorkshopRegistration).createQueryBuilder().delete().execute(),
        this.dataSource.getRepository(EventRegistration).createQueryBuilder().delete().execute(),
        this.dataSource.getRepository(ActivityRegistration).createQueryBuilder().delete().execute(),
        this.dataSource.getRepository(MediaFile).createQueryBuilder().delete().execute(),
      ]);
    }
    return this.content;
  }
  deleteWorkshop(id: number) {
    return this.deleteItem('workshops', id);
  }

  createActivity(payload: Omit<ActivityRecord, 'id'>) {
    return this.createItem('activities', payload);
  }

  updateActivity(id: number, payload: Partial<ActivityRecord>) {
    return this.updateItem('activities', id, payload);
  }

  deleteActivity(id: number) {
    return this.deleteItem('activities', id);
  }

  createEvent(payload: Omit<EventRecord, 'id'>) {
    return this.createItem('events', payload);
  }

  updateEvent(id: number, payload: Partial<EventRecord>) {
    return this.updateItem('events', id, payload);
  }

  deleteEvent(id: number) {
    return this.deleteItem('events', id);
  }

  createTrainer(payload: Omit<TrainerRecord, 'id'>) {
    return this.createItem('trainers', payload);
  }

  updateTrainer(id: number, payload: Partial<TrainerRecord>) {
    return this.updateItem('trainers', id, payload);
  }

  deleteTrainer(id: number) {
    return this.deleteItem('trainers', id);
  }

  createNews(payload: Omit<NewsRecord, 'id'>) {
    return this.createItem('news', payload);
  }

  updateNews(id: number, payload: Partial<NewsRecord>) {
    return this.updateItem('news', id, payload);
  }

  deleteNews(id: number) {
    return this.deleteItem('news', id);
  }

  createMember(payload: Omit<MemberRecord, 'id'>) {
    return this.createItem('members', payload);
  }

  updateMember(id: number, payload: Partial<MemberRecord>) {
    return this.updateItem('members', id, payload);
  }

  deleteMember(id: number) {
    return this.deleteItem('members', id);
  }

  async addWorkshopRegistration(record: Omit<WorkshopRegistrationRecord, 'id'> & { id?: number }) {
    const id = record.id ?? this.nextId(this.content.workshopRegistrations);
    const workshopTitle =
      record.workshopTitle ?? this.findWorkshop(record.workshopId)?.title ?? `Atelier ${record.workshopId}`;
    const saved: WorkshopRegistrationRecord = {
      id,
      workshopId: record.workshopId,
      workshopTitle,
      lastName: record.lastName,
      firstName: record.firstName,
      email: record.email,
      phone: record.phone,
      parentName: record.parentName,
      address: record.address,
      age: record.age,
      gender: record.gender ?? '',
      status: record.status,
      createdAt: record.createdAt,
    };
    this.content.workshopRegistrations.push(saved);
    void this.persist('workshopRegistrations').catch((err) => console.error('persist workshopRegistrations error:', err));
    return saved;
  }

  async deleteWorkshopRegistration(id: number) {
    const index = this.content.workshopRegistrations.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException('Inscription atelier introuvable');
    }
    const [removed] = this.content.workshopRegistrations.splice(index, 1);
    await this.persist('workshopRegistrations');
    return removed;
  }

  async addEventRegistration(record: Omit<EventRegistrationRecord, 'id'> & { id?: number }) {
    const id = record.id ?? this.nextId(this.content.eventRegistrations);
    const eventTitle =
      record.eventTitle ?? this.findEvent(record.eventId)?.title ?? `Evenement ${record.eventId}`;
    const saved: EventRegistrationRecord = {
      id,
      eventId: record.eventId,
      eventTitle,
      lastName: record.lastName,
      firstName: record.firstName,
      email: record.email,
      phone: record.phone,
      parentName: record.parentName,
      address: record.address,
      age: record.age,
      gender: record.gender ?? '',
      placeCount: record.placeCount,
      status: record.status,
      createdAt: record.createdAt,
    };
    this.content.eventRegistrations.push(saved);
    void this.persist('eventRegistrations').catch((err) => console.error('persist eventRegistrations error:', err));
    return saved;
  }

  async deleteEventRegistration(id: number) {
    const index = this.content.eventRegistrations.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException('Inscription evenement introuvable');
    }
    const [removed] = this.content.eventRegistrations.splice(index, 1);
    await this.persist('eventRegistrations');
    return removed;
  }

  async addActivityRegistration(record: Omit<ActivityRegistrationRecord, 'id'> & { id?: number }) {
    const id = record.id ?? this.nextId(this.content.activityRegistrations);
    const activityTitle =
      record.activityTitle ?? this.findActivity(record.activityId)?.title ?? `Activité ${record.activityId}`;
    const saved: ActivityRegistrationRecord = {
      id,
      activityId: record.activityId,
      activityTitle,
      lastName: record.lastName,
      firstName: record.firstName,
      email: record.email,
      phone: record.phone,
      parentName: record.parentName,
      address: record.address,
      age: record.age,
      gender: record.gender ?? '',
      status: record.status,
      createdAt: record.createdAt,
    };
    this.content.activityRegistrations.push(saved);
    void this.persist('activityRegistrations').catch((err) => console.error('persist activityRegistrations error:', err));
    return saved;
  }

  getWorkshopRegistration(id: number) {
    return this.content.workshopRegistrations.find((r) => r.id === id);
  }

  getEventRegistration(id: number) {
    return this.content.eventRegistrations.find((r) => r.id === id);
  }

  getActivityRegistration(id: number) {
    return this.content.activityRegistrations.find((r) => r.id === id);
  }

  async deleteActivityRegistration(id: number) {
    const index = this.content.activityRegistrations.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException('Inscription activité introuvable');
    }
    const [removed] = this.content.activityRegistrations.splice(index, 1);
    await this.persist('activityRegistrations');
    return removed;
  }

  private async createItem<K extends IdCollectionKey>(
    key: K,
    payload: Omit<SiteContent[K][number], 'id'>,
  ): Promise<SiteContent[K][number]> {
    const collection = this.content[key] as SiteContent[K][number][];
    const item = { ...payload, id: this.nextId(collection) } as SiteContent[K][number];
    collection.push(item);
    await this.persist(key);
    return item;
  }

  private async updateItem<K extends IdCollectionKey>(
    key: K,
    id: number,
    payload: Partial<SiteContent[K][number]>,
  ): Promise<SiteContent[K][number]> {
    const collection = this.content[key] as SiteContent[K][number][];
    const index = collection.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new NotFoundException(`Element ${key} introuvable`);
    }
    const updated = { ...collection[index], ...payload, id } as SiteContent[K][number];
    collection[index] = updated;
    await this.persist(key);
    return updated;
  }

  private async deleteItem<K extends IdCollectionKey>(key: K, id: number) {
    const collection = this.content[key] as SiteContent[K][number][];
    const index = collection.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }
    const [removed] = collection.splice(index, 1);
    await this.persist(key);
    return removed;
  }

  private nextId<T extends { id: number }>(collection: T[]) {
    return collection.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  }

  private load(): SiteContent {
    const dir = join(process.cwd(), 'storage', 'data');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    if (!existsSync(this.dataPath)) {
      const seeded = structuredClone(DEFAULT_SITE_CONTENT);
      this.content = seeded;
      this.writeJsonFile();
      return seeded;
    }

    try {
      const raw = readFileSync(this.dataPath, 'utf8');
      const parsed = JSON.parse(raw) as SiteContent;
      return {
        ...structuredClone(DEFAULT_SITE_CONTENT),
        ...parsed,
        workshops: parsed.workshops?.length ? parsed.workshops : DEFAULT_SITE_CONTENT.workshops,
        activities: parsed.activities?.length ? parsed.activities : DEFAULT_SITE_CONTENT.activities,
        events: parsed.events?.length ? parsed.events : DEFAULT_SITE_CONTENT.events,
        trainers: parsed.trainers?.length ? parsed.trainers : DEFAULT_SITE_CONTENT.trainers,
        news: parsed.news?.length ? parsed.news : DEFAULT_SITE_CONTENT.news,
        members: parsed.members ?? [],
        workshopRegistrations: parsed.workshopRegistrations ?? [],
        eventRegistrations: parsed.eventRegistrations ?? [],
        activityRegistrations: parsed.activityRegistrations ?? [],
      };
    } catch {
      const seeded = structuredClone(DEFAULT_SITE_CONTENT);
      this.content = seeded;
      this.writeJsonFile();
      return seeded;
    }
  }

  private async persist(section: PersistedSectionKey): Promise<void> {
    this.writeJsonFile();

    if (!this.dataSource) {
      return;
    }

    await this.writeSections(this.dataSource.getRepository(SiteContentSection), [section]);
  }

  private writeJsonFile(): void {
    const dir = join(process.cwd(), 'storage', 'data');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(this.dataPath, JSON.stringify(this.content, null, 2), 'utf8');
  }

  private async writeSections(
    repository: Repository<SiteContentSection>,
    sections: PersistedSectionKey[],
  ): Promise<void> {
    await repository.save(
      sections.map((section) => ({ section, items: this.content[section] as unknown[] })),
    );
  }
}

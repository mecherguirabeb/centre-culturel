import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ActivityRegistration } from '../../entities/activity-registration.entity.js';
import { EventRegistration } from '../../entities/event-registration.entity.js';
import { WorkshopRegistration } from '../../entities/workshop-registration.entity.js';
import { SiteContentService } from '../content/site-content.service.js';

export type RegistrationTarget = 'workshop' | 'event' | 'activity';

export type RegistrationMember = {
  id: number;
  target: RegistrationTarget;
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

type RegistrationPatch = {
  lastName?: string;
  firstName?: string;
  email?: string;
  phone?: string;
  parentName?: string;
  address?: string;
  age?: number | string;
  gender?: string;
  placeCount?: number | string;
  notes?: string;
  status?: string;
  refId?: number | string;
};

@Injectable()
export class AdminRegistrationsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly siteContent: SiteContentService,
  ) {}

  async list(target: string, refId?: string): Promise<RegistrationMember[]> {
    const filterRef = refId && refId.trim() !== '' ? Number(refId) : undefined;
    const members: RegistrationMember[] = [];

    if (this.accepts(target, 'workshop')) {
      const rows = await this.dataSource.getRepository(WorkshopRegistration).find({
        where: filterRef === undefined ? {} : { workshopId: filterRef },
        order: { id: 'DESC' },
      });
      members.push(...rows.map((row) => this.toMember('workshop', row)));
    }

    if (this.accepts(target, 'event')) {
      const rows = await this.dataSource.getRepository(EventRegistration).find({
        where: filterRef === undefined ? {} : { eventId: filterRef },
        order: { id: 'DESC' },
      });
      members.push(...rows.map((row) => this.toMember('event', row)));
    }

    if (this.accepts(target, 'activity')) {
      const rows = await this.dataSource.getRepository(ActivityRegistration).find({
        where: filterRef === undefined ? {} : { activityId: filterRef },
        order: { id: 'DESC' },
      });
      members.push(...rows.map((row) => this.toMember('activity', row)));
    }

    return members.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async update(target: string, id: number, patch: RegistrationPatch): Promise<RegistrationMember> {
    const kind = this.parseTarget(target);
    const repository = this.repositoryFor(kind);
    const entity = await repository.findOne({ where: { id } });

    if (!entity) {
      throw new NotFoundException('Inscription introuvable');
    }

    const applied = this.applyPatch(kind, entity, patch);
    const saved = await repository.save(applied);
    await this.syncMirror(kind, saved);

    return this.toMember(kind, saved);
  }

  async remove(target: string, id: number): Promise<{ id: number; target: RegistrationTarget }> {
    const kind = this.parseTarget(target);
    const repository = this.repositoryFor(kind);
    const entity = await repository.findOne({ where: { id } });

    if (!entity) {
      throw new NotFoundException('Inscription introuvable');
    }

    await repository.remove(entity);
    await this.dropFromMirror(kind, id);

    return { id, target: kind };
  }

  private accepts(target: string, kind: RegistrationTarget): boolean {
    return target === 'all' || target === kind;
  }

  private parseTarget(target: string): RegistrationTarget {
    if (target === 'workshop' || target === 'event' || target === 'activity') {
      return target;
    }

    throw new BadRequestException('Cible inconnue: utilisez workshop, event ou activity.');
  }

  private repositoryFor(kind: RegistrationTarget): Repository<any> {
    if (kind === 'workshop') {
      return this.dataSource.getRepository(WorkshopRegistration);
    }
    if (kind === 'event') {
      return this.dataSource.getRepository(EventRegistration);
    }
    return this.dataSource.getRepository(ActivityRegistration);
  }

  private applyPatch(kind: RegistrationTarget, entity: any, patch: RegistrationPatch) {
    const textFields = ['lastName', 'firstName', 'email', 'phone', 'parentName', 'address', 'notes', 'status', 'gender'] as const;

    for (const field of textFields) {
      if (patch[field] !== undefined) {
        entity[field] = String(patch[field] ?? '');
      }
    }

    if (patch.age !== undefined) {
      entity.age = Number(patch.age) || 0;
    }

    const finalAge = Number(entity.age ?? 0);
    if (!(finalAge > 0 && finalAge < 15)) {
      entity.parentName = '';
    }

    if (patch.refId !== undefined) {
      const refId = Number(patch.refId);
      if (kind === 'workshop') entity.workshopId = refId;
      if (kind === 'event') entity.eventId = refId;
      if (kind === 'activity') entity.activityId = refId;
    }

    if (kind === 'event' && patch.placeCount !== undefined) {
      entity.placeCount = Number(patch.placeCount) || 1;
    }

    return entity;
  }

  private toMember(kind: RegistrationTarget, row: any): RegistrationMember {
    const refId = Number(
      kind === 'workshop' ? row.workshopId : kind === 'event' ? row.eventId : row.activityId,
    );
    const title =
      kind === 'workshop'
        ? this.siteContent.findWorkshop(refId)?.title
        : kind === 'event'
          ? this.siteContent.findEvent(refId)?.title
          : this.siteContent.findActivity(refId)?.title;
    const fallback =
      kind === 'workshop' ? `Atelier ${refId}` : kind === 'event' ? `Événement ${refId}` : `Activité ${refId}`;

    return {
      id: Number(row.id),
      target: kind,
      refId,
      refTitle: title ?? fallback,
      lastName: row.lastName ?? '',
      firstName: row.firstName ?? '',
      email: row.email ?? '',
      phone: row.phone ?? '',
      parentName: row.parentName ?? '',
      address: row.address ?? '',
      age: Number(row.age ?? 0),
      gender: row.gender ?? '',
      placeCount: Number(row.placeCount ?? 1),
      notes: row.notes ?? '',
      status: row.status ?? 'pending',
      createdAt:
        row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt ?? ''),
    };
  }

  private async syncMirror(kind: RegistrationTarget, saved: any): Promise<void> {
    const member = this.toMember(kind, saved);
    const all = this.siteContent.getAll();
    const mirror =
      kind === 'workshop'
        ? all.workshopRegistrations
        : kind === 'event'
          ? all.eventRegistrations
          : all.activityRegistrations;

    if (!mirror.some((item) => item.id === member.id)) {
      return;
    }

    const base = {
      lastName: member.lastName,
      firstName: member.firstName,
      email: member.email,
      phone: member.phone,
      parentName: member.parentName,
      address: member.address,
      age: member.age,
      gender: member.gender,
      status: member.status,
      createdAt: member.createdAt,
    };

    await this.dropFromMirror(kind, member.id);

    if (kind === 'workshop') {
      await this.siteContent.addWorkshopRegistration({ ...base, id: member.id, workshopId: member.refId });
    } else if (kind === 'event') {
      await this.siteContent.addEventRegistration({
        ...base,
        id: member.id,
        eventId: member.refId,
        placeCount: member.placeCount,
      });
    } else {
      await this.siteContent.addActivityRegistration({ ...base, id: member.id, activityId: member.refId });
    }
  }

  private async dropFromMirror(kind: RegistrationTarget, id: number): Promise<void> {
    try {
      if (kind === 'workshop') {
        await this.siteContent.deleteWorkshopRegistration(id);
      } else if (kind === 'event') {
        await this.siteContent.deleteEventRegistration(id);
      } else {
        await this.siteContent.deleteActivityRegistration(id);
      }
    } catch {
      // Le miroir JSON n'est pas la source de vérité : une absence est tolérée.
    }
  }
}

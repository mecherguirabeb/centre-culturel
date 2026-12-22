import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { EventRegistration } from '../../entities/event-registration.entity.js';
import { SiteContentService } from '../content/site-content.service.js';
import {
  writeInscriptionConfirmationPdf,
  type InscriptionPdfRecord,
} from '../pdf/inscription-pdf.js';

export type EventRegistrationDto = {
  lastName?: string;
  firstName?: string;
  email?: string;
  phone?: string;
  parentName?: string;
  address?: string;
  age?: number | string;
  gender?: string;
  placeCount?: number;
  notes?: string;
};

@Injectable()
export class EventService {
  constructor(
    private readonly siteContent: SiteContentService,
    @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  private readonly registrations: Record<number, any[]> = {};

  listEvents() {
    return { events: this.siteContent.listEvents() };
  }

  getEvent(id: number) {
    const event = this.siteContent.findEvent(Number(id));
    return { id, event };
  }

  async register(id: number, dto: EventRegistrationDto) {
    const age = Number(dto.age ?? 0);
    const record = {
      id: Date.now(),
      eventId: id,
      lastName: dto.lastName ?? '',
      firstName: dto.firstName ?? '',
      email: dto.email ?? '',
      phone: dto.phone ?? '',
      parentName: age > 0 && age < 15 ? (dto.parentName ?? '') : '',
      address: dto.address ?? '',
      age,
      gender: dto.gender ?? '',
      placeCount: Number(dto.placeCount ?? 1),
      notes: dto.notes ?? '',
      status: 'pending',
      createdAt: new Date(),
    };

    const existing = await this.findDuplicateEventRegistration(id, record);
    if (existing) {
      const createdAt =
        existing.createdAt instanceof Date ? existing.createdAt.toISOString() : String(existing.createdAt);
      const fileName = `event-inscription-${id}-${existing.id}.pdf`;
      await this.safeGeneratePdf({ ...existing, createdAt }, id);
      return {
        eventId: id,
        message: 'Vous êtes déjà inscrit(e) à cet événement. Voici votre fiche de confirmation.',
        registration: { ...existing, createdAt },
        pdf: {
          filename: fileName,
          path: `/storage/pdfs/events/${fileName}`,
        },
      };
    }

    if (this.dataSource) {
      const saved = await this.dataSource.getRepository(EventRegistration).save({
        eventId: id,
        lastName: record.lastName,
        firstName: record.firstName,
        email: record.email,
        phone: record.phone,
        parentName: record.parentName,
        address: record.address,
        age: record.age,
        gender: record.gender,
        placeCount: record.placeCount,
        notes: record.notes,
        status: record.status,
      });

      const createdAt = new Date(saved.createdAt).toISOString();
      await this.siteContent.addEventRegistration({
        id: Number(saved.id),
        eventId: id,
        lastName: saved.lastName,
        firstName: saved.firstName,
        email: saved.email ?? '',
        phone: saved.phone ?? '',
        parentName: saved.parentName ?? '',
        address: saved.address ?? '',
        age: Number(saved.age ?? 0),
        gender: saved.gender ?? '',
        placeCount: Number(saved.placeCount ?? 1),
        status: saved.status,
        createdAt,
      });

      const fileName = `event-inscription-${id}-${saved.id}.pdf`;
      await this.safeGeneratePdf({ ...saved, createdAt }, id);

      return {
        eventId: id,
        message: 'Inscription à l’événement enregistrée',
        registration: {
          ...saved,
          createdAt,
        },
        pdf: {
          filename: fileName,
          path: `/storage/pdfs/events/${fileName}`,
        },
      };
    }

    if (!this.registrations[id]) {
      this.registrations[id] = [];
    }

    this.registrations[id].push(record);

    const createdAt =
      record.createdAt instanceof Date ? record.createdAt.toISOString() : String(record.createdAt);
    await this.siteContent.addEventRegistration({
      id: record.id,
      eventId: id,
      lastName: record.lastName,
      firstName: record.firstName,
      email: record.email,
      phone: record.phone,
      parentName: record.parentName,
      address: record.address,
      age: record.age,
      gender: record.gender,
      placeCount: record.placeCount,
      status: record.status,
      createdAt,
    });

    const fileName = `event-inscription-${id}-${record.id}.pdf`;
    await this.safeGeneratePdf(record, id);

    return {
      eventId: id,
      message: 'Inscription à l’événement enregistrée',
      registration: { ...record, createdAt },
      pdf: {
        filename: fileName,
        path: `/storage/pdfs/events/${fileName}`,
      },
    };
  }

  private async findDuplicateEventRegistration(id: number, record: any) {
    const targetFirstName = this.normalize(record.firstName);
    const targetLastName = this.normalize(record.lastName);
    const targetEmail = this.normalize(record.email);
    const targetPhone = this.normalize(record.phone);

    const matches = (item: any) => {
      const sameFirstName = this.normalize(item.firstName) === targetFirstName;
      const sameLastName = this.normalize(item.lastName) === targetLastName;
      const itemPhone = this.normalize(item.phone ?? '');
      const itemEmail = this.normalize(item.email ?? '');

      if (sameFirstName && sameLastName) {
        if (targetPhone && itemPhone) {
          return itemPhone === targetPhone;
        }
        if (targetEmail && itemEmail) {
          return itemEmail === targetEmail;
        }
        return true;
      }
      return false;
    };

    if (this.dataSource) {
      const eventRegistrations = await this.dataSource
        .getRepository(EventRegistration)
        .find({ where: { eventId: id } });
      return eventRegistrations.find(matches) ?? null;
    }

    const eventRegistrations = this.registrations[id] ?? [];
    return eventRegistrations.find(matches) ?? null;
  }

  private normalize(value?: string | null) {
    return String(value ?? '').trim().toLowerCase();
  }

  private async safeGeneratePdf(record: InscriptionPdfRecord & { id: number }, eventId: number) {
    try {
      await this.generatePdf(record, eventId);
    } catch (err) {
      console.error('PDF event generation error:', err);
    }
  }

  private async generatePdf(record: InscriptionPdfRecord & { id: number }, eventId: number) {
    const uploadDir = join(process.cwd(), 'storage', 'pdfs', 'events');
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `event-inscription-${eventId}-${record.id}.pdf`;
    const filePath = join(uploadDir, fileName);
    const eventName = this.getEventName(eventId);

    const createdAt =
      record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt;

    await writeInscriptionConfirmationPdf(filePath, 'event', eventName, {
      ...record,
      createdAt,
    });

    return filePath;
  }

  private getEventName(id: number) {
    return this.siteContent.findEvent(id)?.title ?? `Événement ${id}`;
  }
}

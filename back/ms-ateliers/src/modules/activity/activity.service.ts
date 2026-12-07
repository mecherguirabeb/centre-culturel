import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { ActivityRegistration } from '../../entities/activity-registration.entity.js';
import { SiteContentService } from '../content/site-content.service.js';
import {
  writeInscriptionConfirmationPdf,
  type InscriptionPdfRecord,
} from '../pdf/inscription-pdf.js';

type RegistrationDto = {
  lastName?: string;
  firstName?: string;
  email?: string;
  phone?: string;
  parentName?: string;
  address?: string;
  age?: number | string;
  gender?: string;
  notes?: string;
};

@Injectable()
export class ActivityService {
  constructor(
    private readonly siteContent: SiteContentService,
    @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  private readonly registrations: Record<number, any[]> = {};

  listActivities() {
    return { activities: this.siteContent.listActivities() };
  }

  getActivity(id: number) {
    const activity = this.siteContent.findActivity(Number(id));
    return { id, activity };
  }

  async register(id: number, dto: RegistrationDto) {
    const age = Number(dto.age ?? 0);
    const record = {
      id: Date.now(),
      activityId: id,
      lastName: dto.lastName ?? '',
      firstName: dto.firstName ?? '',
      email: dto.email ?? '',
      phone: dto.phone ?? '',
      parentName: age > 0 && age < 15 ? (dto.parentName ?? '') : '',
      address: dto.address ?? '',
      age,
      gender: dto.gender ?? '',
      notes: dto.notes ?? '',
      status: 'pending',
      createdAt: new Date(),
    };

    const existing = await this.findDuplicate(id, record);
    if (existing) {
      const createdAt =
        existing.createdAt instanceof Date ? existing.createdAt.toISOString() : String(existing.createdAt);
      const fileName = `activity-inscription-${id}-${existing.id}.pdf`;
      void this.generatePdf({ ...existing, createdAt }, id).catch((err) => console.error('PDF activity background error:', err));
      return {
        activityId: id,
        message: 'Vous êtes déjà inscrit(e) à cette activité. Voici votre fiche de confirmation.',
        registration: { ...existing, createdAt },
        pdf: {
          filename: fileName,
          path: `/storage/pdfs/activities/${fileName}`,
        },
      };
    }

    if (this.dataSource) {
      const saved = await this.dataSource.getRepository(ActivityRegistration).save({
        activityId: id,
        lastName: record.lastName,
        firstName: record.firstName,
        email: record.email,
        phone: record.phone,
        parentName: record.parentName,
        address: record.address,
        age: record.age,
        gender: record.gender,
        notes: record.notes,
        status: record.status,
      });

      const createdAt = new Date(saved.createdAt).toISOString();
      await this.siteContent.addActivityRegistration({
        id: Number(saved.id),
        activityId: id,
        lastName: saved.lastName,
        firstName: saved.firstName,
        email: saved.email ?? '',
        phone: saved.phone ?? '',
        parentName: saved.parentName ?? '',
        address: saved.address ?? '',
        age: Number(saved.age ?? 0),
        gender: saved.gender ?? '',
        status: saved.status,
        createdAt,
      });

      const fileName = `activity-inscription-${id}-${saved.id}.pdf`;
      void this.generatePdf({ ...saved, createdAt }, id).catch((err) => console.error('PDF activity background error:', err));

      return {
        activityId: id,
        message: 'Inscription enregistrée',
        registration: { ...saved, createdAt },
        pdf: {
          filename: fileName,
          path: `/storage/pdfs/activities/${fileName}`,
        },
      };
    }

    if (!this.registrations[id]) {
      this.registrations[id] = [];
    }

    this.registrations[id].push(record);

    const createdAt =
      record.createdAt instanceof Date ? record.createdAt.toISOString() : String(record.createdAt);
    await this.siteContent.addActivityRegistration({
      id: record.id,
      activityId: id,
      lastName: record.lastName,
      firstName: record.firstName,
      email: record.email,
      phone: record.phone,
      parentName: record.parentName,
      address: record.address,
      age: record.age,
      gender: record.gender,
      status: record.status,
      createdAt,
    });

    const fileName = `activity-inscription-${id}-${record.id}.pdf`;
    void this.generatePdf(record, id).catch((err) => console.error('PDF activity background error:', err));

    return {
      activityId: id,
      message: 'Inscription enregistrée',
      registration: { ...record, createdAt },
      pdf: {
        filename: fileName,
        path: `/storage/pdfs/activities/${fileName}`,
      },
    };
  }

  private async findDuplicate(id: number, record: any) {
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
      const rows = await this.dataSource
        .getRepository(ActivityRegistration)
        .find({ where: { activityId: id } });
      return rows.find(matches) ?? null;
    }

    const rows = this.registrations[id] ?? [];
    return rows.find(matches) ?? null;
  }

  private normalize(value?: string | null) {
    return String(value ?? '').trim().toLowerCase();
  }

  private async generatePdf(record: InscriptionPdfRecord & { id: number }, activityId: number) {
    const uploadDir = join(process.cwd(), 'storage', 'pdfs', 'activities');
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `activity-inscription-${activityId}-${record.id}.pdf`;
    const filePath = join(uploadDir, fileName);
    const activityName = this.siteContent.findActivity(activityId)?.title ?? `Activité ${activityId}`;
    const createdAt =
      record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt;

    await writeInscriptionConfirmationPdf(filePath, 'activity', activityName, {
      ...record,
      createdAt,
    });

    return filePath;
  }
}

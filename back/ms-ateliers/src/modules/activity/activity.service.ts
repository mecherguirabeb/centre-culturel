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

    if (await this.hasDuplicate(id, record)) {
      throw new ConflictException('Une inscription identique a déjà été enregistrée pour cette activité.');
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

      const pdfPath = await this.generatePdf({ ...saved, createdAt }, id);
      const fileName = pdfPath.split(/[\\/]/).pop() ?? `activity-inscription-${id}-${saved.id}.pdf`;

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

    const pdfPath = await this.generatePdf(record, id);
    const fileName = pdfPath.split(/[\\/]/).pop() ?? `activity-inscription-${id}-${record.id}.pdf`;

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

  private async hasDuplicate(id: number, record: any) {
    const targetFirstName = this.normalize(record.firstName);
    const targetLastName = this.normalize(record.lastName);
    const targetEmail = this.normalize(record.email);
    const targetPhone = this.normalize(record.phone);

    if (this.dataSource) {
      const rows = await this.dataSource
        .getRepository(ActivityRegistration)
        .find({ where: { activityId: id } });
      return rows.some((item) => {
        const sameFirstName = this.normalize(item.firstName) === targetFirstName;
        const sameLastName = this.normalize(item.lastName) === targetLastName;
        const sameEmail = this.normalize(item.email) === targetEmail;
        const samePhone = !targetPhone || this.normalize(item.phone ?? '') === targetPhone;
        return sameFirstName && sameLastName && (sameEmail || samePhone);
      });
    }

    return (this.registrations[id] ?? []).some((item) => {
      const sameFirstName = this.normalize(item.firstName) === targetFirstName;
      const sameLastName = this.normalize(item.lastName) === targetLastName;
      const sameEmail = this.normalize(item.email) === targetEmail;
      const samePhone = !targetPhone || this.normalize(item.phone) === targetPhone;
      return sameFirstName && sameLastName && (sameEmail || samePhone);
    });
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

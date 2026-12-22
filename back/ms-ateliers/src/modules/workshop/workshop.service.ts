import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { WorkshopRegistration } from '../../entities/workshop-registration.entity.js';
import { User } from '../../entities/user.entity.js';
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
export class WorkshopService {
  constructor(
    private readonly siteContent: SiteContentService,
    @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  private readonly registrations: Record<number, any[]> = {};

  listWorkshops() {
    return { workshops: this.siteContent.listWorkshops() };
  }

  getFormateurs() {
    if (this.dataSource) {
      return this.dataSource.getRepository(User).find({
        where: { isActive: true },
        order: { lastName: 'ASC', firstName: 'ASC' },
      });
    }
    return [];
  }

  getWorkshop(id: number) {
    const workshop = this.siteContent.findWorkshop(Number(id));
    return { id, workshop };
  }

  async register(id: number, dto: RegistrationDto) {
    const age = Number(dto.age ?? 0);
    const record = {
      id: Date.now(),
      workshopId: id,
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

    const existing = await this.findDuplicateWorkshopRegistration(id, record);
    if (existing) {
      const createdAt =
        existing.createdAt instanceof Date ? existing.createdAt.toISOString() : String(existing.createdAt);
      const fileName = `workshop-inscription-${id}-${existing.id}.pdf`;
      await this.safeGeneratePdf({ ...existing, createdAt }, id);
      return {
        workshopId: id,
        message: 'Vous êtes déjà inscrit(e) à cet atelier. Voici votre fiche de confirmation.',
        registration: { ...existing, createdAt },
        pdf: {
          filename: fileName,
          path: `/storage/pdfs/workshops/${fileName}`,
        },
      };
    }

    if (this.dataSource) {
      const saved = await this.dataSource.getRepository(WorkshopRegistration).save({
        workshopId: id,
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
      await this.siteContent.addWorkshopRegistration({
        id: Number(saved.id),
        workshopId: id,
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

      const fileName = `workshop-inscription-${id}-${saved.id}.pdf`;
      await this.safeGeneratePdf({ ...saved, createdAt }, id);

      return {
        workshopId: id,
        message: 'Inscription enregistrée',
        registration: {
          ...saved,
          createdAt,
        },
        pdf: {
          filename: fileName,
          path: `/storage/pdfs/workshops/${fileName}`,
        },
      };
    }

    if (!this.registrations[id]) {
      this.registrations[id] = [];
    }

    this.registrations[id].push(record);

    const createdAt =
      record.createdAt instanceof Date ? record.createdAt.toISOString() : String(record.createdAt);
    await this.siteContent.addWorkshopRegistration({
      id: record.id,
      workshopId: id,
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

    const fileName = `workshop-inscription-${id}-${record.id}.pdf`;
    await this.safeGeneratePdf(record, id);

    return {
      workshopId: id,
      message: 'Inscription enregistrée',
      registration: { ...record, createdAt },
      pdf: {
        filename: fileName,
        path: `/storage/pdfs/workshops/${fileName}`,
      },
    };
  }

  private async findDuplicateWorkshopRegistration(id: number, record: any) {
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
      const workshopRegistrations = await this.dataSource
        .getRepository(WorkshopRegistration)
        .find({ where: { workshopId: id } });
      return workshopRegistrations.find(matches) ?? null;
    }

    const workshopRegistrations = this.registrations[id] ?? [];
    return workshopRegistrations.find(matches) ?? null;
  }

  private normalize(value?: string | null) {
    return String(value ?? '').trim().toLowerCase();
  }

  private async safeGeneratePdf(record: InscriptionPdfRecord & { id: number }, workshopId: number) {
    try {
      await this.generatePdf(record, workshopId);
    } catch (err) {
      console.error('PDF workshop generation error:', err);
    }
  }

  private async generatePdf(record: InscriptionPdfRecord & { id: number }, workshopId: number) {
    const uploadDir = join(process.cwd(), 'storage', 'pdfs', 'workshops');
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `workshop-inscription-${workshopId}-${record.id}.pdf`;
    const filePath = join(uploadDir, fileName);
    const workshopName = this.getWorkshopName(workshopId);

    const createdAt =
      record.createdAt instanceof Date ? record.createdAt.toISOString() : record.createdAt;

    await writeInscriptionConfirmationPdf(filePath, 'workshop', workshopName, {
      ...record,
      createdAt,
    });

    return filePath;
  }

  private getWorkshopName(id: number) {
    return this.siteContent.findWorkshop(id)?.title ?? `Atelier ${id}`;
  }

  async deleteRegistration(workshopId: number, registrationId: number) {
    if (this.dataSource) {
      // Supprimer de la base de données
      const result = await this.dataSource.getRepository(WorkshopRegistration).delete(registrationId);

      if (result.affected === 0) {
        throw new Error('Inscription non trouvée');
      }

      // Supprimer du contenu du site
      await this.siteContent.deleteWorkshopRegistration(registrationId);
    } else {
      // Supprimer de la mémoire
      if (this.registrations[workshopId]) {
        const index = this.registrations[workshopId].findIndex(r => r.id === registrationId);
        if (index !== -1) {
          this.registrations[workshopId].splice(index, 1);
          await this.siteContent.deleteWorkshopRegistration(registrationId);
        } else {
          throw new Error('Inscription non trouvée');
        }
      } else {
        throw new Error('Inscription non trouvée');
      }
    }

    return {
      message: 'Inscription supprimée avec succès',
      registrationId,
    };
  }
}

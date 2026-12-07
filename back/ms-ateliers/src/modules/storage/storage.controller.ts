import { Controller, Get, Optional, Param, Res } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Response } from 'express';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { ActivityRegistration } from '../../entities/activity-registration.entity.js';
import { EventRegistration } from '../../entities/event-registration.entity.js';
import { WorkshopRegistration } from '../../entities/workshop-registration.entity.js';
import { SiteContentService } from '../content/site-content.service.js';
import { waitForPdf, writeInscriptionConfirmationPdf } from '../pdf/inscription-pdf.js';

@Controller('storage')
export class StorageController {
  constructor(
    private readonly siteContent: SiteContentService,
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  @Get('pdfs/workshops/:fileName')
  async getWorkshopPdf(@Param('fileName') fileName: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'storage', 'pdfs', 'workshops', fileName);
    await waitForPdf(filePath);

    if (!existsSync(filePath)) {
      const match = fileName.match(/workshop-inscription-(\d+)-(\d+)\.pdf/);
      if (match) {
        const workshopId = Number(match[1]);
        const registrationId = Number(match[2]);
        const workshop = this.siteContent.findWorkshop(workshopId);
        const workshopTitle = workshop?.title ?? `Atelier ${workshopId}`;
        const reg =
          this.siteContent.getWorkshopRegistration(registrationId) ??
          (await this.dataSource?.getRepository(WorkshopRegistration).findOne({ where: { id: registrationId } }));
        mkdirSync(join(process.cwd(), 'storage', 'pdfs', 'workshops'), { recursive: true });
        await writeInscriptionConfirmationPdf(filePath, 'workshop', workshopTitle, {
          firstName: reg?.firstName ?? 'Participant',
          lastName: reg?.lastName ?? '',
          phone: reg?.phone ?? '',
          email: reg?.email ?? '',
          address: reg?.address ?? '',
          age: reg?.age ?? '',
          gender: reg?.gender ?? '',
          parentName: reg?.parentName ?? '',
          status: reg?.status ?? 'confirmé',
          createdAt: reg?.createdAt ?? new Date().toISOString(),
        });
      }
    }

    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF introuvable' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.sendFile(filePath);
  }

  @Get('pdfs/events/:fileName')
  async getEventPdf(@Param('fileName') fileName: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'storage', 'pdfs', 'events', fileName);
    await waitForPdf(filePath);

    if (!existsSync(filePath)) {
      const match = fileName.match(/event-inscription-(\d+)-(\d+)\.pdf/);
      if (match) {
        const eventId = Number(match[1]);
        const registrationId = Number(match[2]);
        const event = this.siteContent.findEvent(eventId);
        const eventTitle = event?.title ?? `Événement ${eventId}`;
        const reg =
          this.siteContent.getEventRegistration(registrationId) ??
          (await this.dataSource?.getRepository(EventRegistration).findOne({ where: { id: registrationId } }));
        mkdirSync(join(process.cwd(), 'storage', 'pdfs', 'events'), { recursive: true });
        await writeInscriptionConfirmationPdf(filePath, 'event', eventTitle, {
          firstName: reg?.firstName ?? 'Participant',
          lastName: reg?.lastName ?? '',
          phone: reg?.phone ?? '',
          email: reg?.email ?? '',
          address: (reg as any)?.address ?? '',
          age: reg?.age ?? '',
          gender: reg?.gender ?? '',
          placeCount: reg?.placeCount ?? 1,
          parentName: reg?.parentName ?? '',
          status: reg?.status ?? 'confirmé',
          createdAt: reg?.createdAt ?? new Date().toISOString(),
        });
      }
    }

    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF introuvable' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.sendFile(filePath);
  }

  @Get('pdfs/activities/:fileName')
  async getActivityPdf(@Param('fileName') fileName: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'storage', 'pdfs', 'activities', fileName);
    await waitForPdf(filePath);

    if (!existsSync(filePath)) {
      const match = fileName.match(/activity-inscription-(\d+)-(\d+)\.pdf/);
      if (match) {
        const activityId = Number(match[1]);
        const registrationId = Number(match[2]);
        const activity = this.siteContent.findActivity(activityId);
        const activityTitle = activity?.title ?? `Activité ${activityId}`;
        const reg =
          this.siteContent.getActivityRegistration(registrationId) ??
          (await this.dataSource?.getRepository(ActivityRegistration).findOne({ where: { id: registrationId } }));
        mkdirSync(join(process.cwd(), 'storage', 'pdfs', 'activities'), { recursive: true });
        await writeInscriptionConfirmationPdf(filePath, 'activity', activityTitle, {
          firstName: reg?.firstName ?? 'Participant',
          lastName: reg?.lastName ?? '',
          phone: reg?.phone ?? '',
          email: reg?.email ?? '',
          address: reg?.address ?? '',
          age: reg?.age ?? '',
          gender: reg?.gender ?? '',
          parentName: reg?.parentName ?? '',
          status: reg?.status ?? 'confirmé',
          createdAt: reg?.createdAt ?? new Date().toISOString(),
        });
      }
    }

    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF introuvable' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.sendFile(filePath);
  }
}

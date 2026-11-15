import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

@Controller('storage')
export class StorageController {
  @Get('pdfs/workshops/:fileName')
  getWorkshopPdf(@Param('fileName') fileName: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'storage', 'pdfs', 'workshops', fileName);
    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF introuvable' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.sendFile(filePath);
  }

  @Get('pdfs/events/:fileName')
  getEventPdf(@Param('fileName') fileName: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'storage', 'pdfs', 'events', fileName);
    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF introuvable' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.sendFile(filePath);
  }

  @Get('pdfs/activities/:fileName')
  getActivityPdf(@Param('fileName') fileName: string, @Res() res: Response) {
    const filePath = join(process.cwd(), 'storage', 'pdfs', 'activities', fileName);
    if (!existsSync(filePath)) {
      return res.status(404).json({ message: 'PDF introuvable' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    return res.sendFile(filePath);
  }
}

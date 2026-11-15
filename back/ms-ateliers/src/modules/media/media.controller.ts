import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { existsSync, createReadStream } from 'node:fs';
import { join } from 'node:path';
import { AdminRoleGuard } from '../content/admin-role.guard.js';
import { MediaService } from './media.service.js';

const MAX_UPLOAD_BYTES = Number(process.env.MEDIA_MAX_UPLOAD_MB ?? 10) * 1024 * 1024;

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'), AdminRoleGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  upload(@UploadedFile() file: Express.Multer.File) {
    if (!file?.buffer?.length) {
      return { error: 'Aucune image reçue. Sélectionnez un fichier.' };
    }

    return this.media.save({ buffer: file.buffer });
  }

  @Get(':key')
  async serve(@Param('key') key: string, @Res() res: Response) {
    try {
      const { stream, contentType } = await this.media.open(key);

      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      stream.pipe(res);
    } catch {
      // Si l'image n'est pas trouvée (ex: anciennes photos de test), renvoyer le logo Dose d'Art
      const fallback = join(process.cwd(), 'assets', 'dose-dart-logo.jpeg');
      if (existsSync(fallback)) {
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        createReadStream(fallback).pipe(res);
      } else {
        res.status(404).json({ message: 'Média introuvable' });
      }
    }
  }
}

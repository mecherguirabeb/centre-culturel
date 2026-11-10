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
    const { stream, contentType } = await this.media.open(key);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    stream.pipe(res);
  }
}

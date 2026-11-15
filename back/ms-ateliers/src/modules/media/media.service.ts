import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import { promises as fsp } from 'node:fs';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { MediaFile } from '../../entities/media-file.entity.js';

export type StoredMedia = { key: string; url: string };

type ImageFormat = { ext: string; contentType: string; mime: string };

/** Le SVG est volontairement exclu : servi depuis la même origine, il peut porter du script. */
const FORMATS: ImageFormat[] = [
  { ext: 'jpg', contentType: 'image/jpeg', mime: 'image/jpeg' },
  { ext: 'png', contentType: 'image/png', mime: 'image/png' },
  { ext: 'gif', contentType: 'image/gif', mime: 'image/gif' },
  { ext: 'webp', contentType: 'image/webp', mime: 'image/webp' },
];

function detectFormat(buffer: Buffer): ImageFormat | null {
  if (buffer.length < 12) {
    return null;
  }

  const head = buffer.subarray(0, 12);
  const text = (start: number, length: number) =>
    String.fromCharCode(...head.subarray(start, start + length));

  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return FORMATS.find((format) => format.ext === 'jpg') ?? null;
  }
  if (head[0] === 0x89 && text(1, 3) === 'PNG') {
    return FORMATS.find((format) => format.ext === 'png') ?? null;
  }
  if ((text(0, 3) === 'GIF' && text(3, 3) === '89a') || (text(0, 3) === 'GIF' && text(3, 3) === '87a')) {
    return FORMATS.find((format) => format.ext === 'gif') ?? null;
  }
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') {
    return FORMATS.find((format) => format.ext === 'webp') ?? null;
  }

  return null;
}

@Injectable()
export class MediaService {
  private readonly driver = process.env.MEDIA_DRIVER === 's3' ? 's3' : 'disk';
  private readonly bucket = process.env.S3_BUCKET ?? 'dose-media';
  private readonly region = process.env.S3_REGION ?? 'us-east-1';
  private readonly endpoint = process.env.S3_ENDPOINT;
  private s3Client: S3Client | null = null;

  constructor(
    @InjectDataSource() private readonly dataSource?: DataSource,
  ) {}

  get mode(): 's3' | 'disk' {
    return this.driver;
  }

  async save(file: { buffer: Buffer }): Promise<StoredMedia> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Aucun fichier reçu.');
    }

    const format = detectFormat(file.buffer);
    if (!format) {
      throw new BadRequestException('Format non supporté : envoyez une image JPEG, PNG, GIF ou WEBP.');
    }

    const key = `${randomUUID()}.${format.ext}`;

    if (this.driver === 's3') {
      await this.sendObject(key, file.buffer, format);
    } else {
      // 1. Sauvegarde dans le cache disque local
      try {
        const dir = this.diskDir();
        await fsp.writeFile(join(dir, key), file.buffer);
      } catch (error) {
        console.error('Erreur écriture disque média:', error);
      }

      // 2. Sauvegarde permanente dans la BDD Neon PostgreSQL
      if (this.dataSource) {
        try {
          await this.dataSource.getRepository(MediaFile).save({
            key,
            contentType: format.contentType,
            data: file.buffer.toString('base64'),
          });
        } catch (dbError) {
          console.error('Erreur sauvegarde média BDD:', dbError);
        }
      }
    }

    return { key, url: this.publicUrl(key) };
  }

  async open(key: string): Promise<{ stream: NodeJS.ReadableStream; contentType: string }> {
    const format = FORMATS.find((candidate) => key.endsWith(`.${candidate.ext}`));
    if (!format) {
      throw new BadRequestException('Média inconnu.');
    }

    if (this.driver === 's3') {
      const response = await this.client().send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );

      if (!response.Body) {
        throw new BadRequestException('Média introuvable.');
      }

      return { stream: response.Body as NodeJS.ReadableStream, contentType: format.contentType };
    }

    // 1. Essayer depuis le cache disque local
    try {
      const localPath = this.diskPath(key);
      if (existsSync(localPath)) {
        return { stream: createReadStream(localPath), contentType: format.contentType };
      }
    } catch {}

    // 2. Si non présent sur disque (ex: redémarrage Render), charger depuis la BDD Neon
    if (this.dataSource) {
      try {
        const record = await this.dataSource.getRepository(MediaFile).findOne({ where: { key } });
        if (record?.data) {
          const buffer = Buffer.from(record.data, 'base64');
          // Mettre en cache disque local pour les prochaines requêtes
          try {
            const dir = this.diskDir();
            await fsp.writeFile(join(dir, key), buffer);
          } catch {}

          return {
            stream: Readable.from(buffer),
            contentType: record.contentType || format.contentType,
          };
        }
      } catch (dbError) {
        console.error('Erreur lecture média BDD:', dbError);
      }
    }

    throw new BadRequestException('Média introuvable.');
  }

  /** Sert aussi au script de migration pour rapatrier les anciennes images base64. */
  async saveBase64(dataUrl: string): Promise<StoredMedia> {
    const match = /^data:image\/[a-z+.-]+;base64,(.+)$/is.exec(dataUrl.trim());
    if (!match) {
      throw new BadRequestException('Image base64 illisible.');
    }

    return this.save({ buffer: Buffer.from(match[1], 'base64') });
  }

  private async sendObject(key: string, buffer: Buffer, format: ImageFormat) {
    await this.client().send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: format.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
        ContentMD5: createHash('md5').update(buffer).digest('base64'),
      }),
    );
  }

  private client(): S3Client {
    if (this.s3Client) {
      return this.s3Client;
    }

    const accessKeyId = process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

    if (!accessKeyId || !secretAccessKey) {
      throw new BadRequestException(
        'MEDIA_DRIVER=s3 demande S3_ACCESS_KEY_ID et S3_SECRET_ACCESS_KEY.',
      );
    }

    this.s3Client = new S3Client({
      region: this.region,
      endpoint: this.endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });

    return this.s3Client;
  }

  private publicUrl(key: string) {
    return `/media/${key}`;
  }

  private diskDir() {
    const dir = join(process.cwd(), 'storage', 'media');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  private diskPath(key: string) {
    if (!/^[a-f0-9-]+\.(jpg|png|gif|webp)$/i.test(key)) {
      throw new BadRequestException('Média inconnu.');
    }
    return join(this.diskDir(), key);
  }
}

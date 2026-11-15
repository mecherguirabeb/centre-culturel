import { Controller, Get } from '@nestjs/common';
import { SiteContentService } from './site-content.service.js';

@Controller('public')
export class PublicContentController {
  constructor(private readonly siteContent: SiteContentService) {}

  @Get('site')
  getSite() {
    const data = this.siteContent.getPublic();

    // Formater les URLs des images
    const formatUrls = (items: any[]) => {
      return items.map((item) => {
        const formatField = (val: string) => {
          if (!val) return val;
          // Nettoyer toute URL pointant vers localhost:3000
          if (val.includes('localhost:3000')) {
            val = val.replace(/^https?:\/\/localhost:3000/, '');
          }
          if (val.startsWith('http://') || val.startsWith('https://')) return val;
          if (val.startsWith('/media/')) return val;
          // Si c'est une clé (UUID.ext), ajouter /media/
          if (/^[a-f0-9-]+\.(jpg|png|gif|webp)$/i.test(val)) return `/media/${val}`;
          return val;
        };
        if (item.image) {
          item.image = formatField(item.image);
        }
        if (item.cover) {
          item.cover = formatField(item.cover);
        }
        if (item.backgroundImage) {
          item.backgroundImage = formatField(item.backgroundImage);
        }
        if (item.gallery && Array.isArray(item.gallery)) {
          item.gallery = item.gallery.map((img: string) => formatField(img));
        }
        return item;
      });
    };

    return {
      workshops: formatUrls(data.workshops),
      activities: formatUrls(data.activities),
      events: formatUrls(data.events),
      trainers: formatUrls(data.trainers),
      news: formatUrls(data.news),
      tickerNews: formatUrls(data.tickerNews),
    };
  }
}

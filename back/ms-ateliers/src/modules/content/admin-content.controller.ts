import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AdminRoleGuard } from './admin-role.guard.js';
import { SiteContentService } from './site-content.service.js';
import type {
  ActivityRecord,
  EventRecord,
  MemberRecord,
  NewsRecord,
  TrainerRecord,
  WorkshopRecord,
} from './site-content.types.js';

@Controller('admin/content')
@UseGuards(AuthGuard('jwt'), AdminRoleGuard)
export class AdminContentController {
  constructor(private readonly siteContent: SiteContentService) {}

  @Get()
  getAll() {
    console.log('Appel de getAll()');
    try {
      const data = this.siteContent.getAll();
      
      // Formater les URLs des images
      const formatUrls = (items: any[]) => {
        return items.map(item => {
          const formatField = (val: string) => {
            if (!val) return val;
            // Si c'est déjà une URL complète, ne pas modifier
            if (val.startsWith('http') || val.startsWith('/media/')) return val;
            // Si c'est une clé (UUID.ext), ajouter /media/
            if (/^[a-f0-9-]+\.(jpg|png|gif|webp)$/i.test(val)) return `/media/${val}`;
            // Sinon, c'est du texte normal, ne pas modifier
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
      
      const result = {
        ...data,
        workshops: formatUrls(data.workshops),
        activities: formatUrls(data.activities),
        events: formatUrls(data.events),
        trainers: formatUrls(data.trainers),
        news: formatUrls(data.news),
      };
      
      console.log('Résultat getAll:', result);
      return result;
    } catch (error) {
      console.error('Erreur dans getAll:', error);
      throw error;
    }
  }

  @Post('reset-all')
  resetAll() {
    return this.siteContent.resetAll();
  }
  @Post('workshops')
  createWorkshop(@Body() body: Omit<WorkshopRecord, 'id'>) {
    return this.siteContent.createWorkshop(body);
  }

  @Patch('workshops/:id')
  updateWorkshop(@Param('id') id: string, @Body() body: Partial<WorkshopRecord>) {
    return this.siteContent.updateWorkshop(Number(id), body);
  }

  @Delete('workshops/:id')
  deleteWorkshop(@Param('id') id: string) {
    return this.siteContent.deleteWorkshop(Number(id));
  }

  @Post('activities')
  createActivity(@Body() body: Omit<ActivityRecord, 'id'>) {
    return this.siteContent.createActivity(body);
  }

  @Patch('activities/:id')
  updateActivity(@Param('id') id: string, @Body() body: Partial<ActivityRecord>) {
    return this.siteContent.updateActivity(Number(id), body);
  }

  @Delete('activities/:id')
  deleteActivity(@Param('id') id: string) {
    return this.siteContent.deleteActivity(Number(id));
  }

  @Post('events')
  createEvent(@Body() body: Omit<EventRecord, 'id'>) {
    return this.siteContent.createEvent(body);
  }

  @Patch('events/:id')
  updateEvent(@Param('id') id: string, @Body() body: Partial<EventRecord>) {
    return this.siteContent.updateEvent(Number(id), body);
  }

  @Delete('events/:id')
  deleteEvent(@Param('id') id: string) {
    return this.siteContent.deleteEvent(Number(id));
  }

  @Post('trainers')
  createTrainer(@Body() body: Omit<TrainerRecord, 'id'>) {
    return this.siteContent.createTrainer(body);
  }

  @Patch('trainers/:id')
  updateTrainer(@Param('id') id: string, @Body() body: Partial<TrainerRecord>) {
    return this.siteContent.updateTrainer(Number(id), body);
  }

  @Delete('trainers/:id')
  deleteTrainer(@Param('id') id: string) {
    return this.siteContent.deleteTrainer(Number(id));
  }

  @Post('news')
  createNews(@Body() body: Omit<NewsRecord, 'id'>) {
    return this.siteContent.createNews(body);
  }

  @Patch('news/:id')
  updateNews(@Param('id') id: string, @Body() body: Partial<NewsRecord>) {
    return this.siteContent.updateNews(Number(id), body);
  }

  @Delete('news/:id')
  deleteNews(@Param('id') id: string) {
    return this.siteContent.deleteNews(Number(id));
  }

  @Post('members')
  createMember(@Body() body: Omit<MemberRecord, 'id'>) {
    return this.siteContent.createMember(body);
  }

  @Patch('members/:id')
  updateMember(@Param('id') id: string, @Body() body: Partial<MemberRecord>) {
    return this.siteContent.updateMember(Number(id), body);
  }

  @Delete('members/:id')
  deleteMember(@Param('id') id: string) {
    return this.siteContent.deleteMember(Number(id));
  }

  @Delete('registrations/workshops/:id')
  deleteWorkshopRegistration(@Param('id') id: string) {
    return this.siteContent.deleteWorkshopRegistration(Number(id));
  }

  @Delete('registrations/events/:id')
  deleteEventRegistration(@Param('id') id: string) {
    return this.siteContent.deleteEventRegistration(Number(id));
  }
}

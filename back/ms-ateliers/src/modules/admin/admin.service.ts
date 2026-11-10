import { Injectable } from '@nestjs/common';
import { SiteContentService } from '../content/site-content.service.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly siteContent: SiteContentService
  ) {}

  getDashboard() {
    const content = this.siteContent.getAll();
    return {
      message: 'Vue globale administrateur',
      stats: {
        activities: content.activities.length,
        workshops: content.workshops.length,
        events: content.events.length,
        trainers: content.trainers.length,
        news: content.news.length,
        members: content.members.length,
        workshopRegistrations: content.workshopRegistrations.length,
        eventRegistrations: content.eventRegistrations.length,
      },
    };
  }
}

import { ActivityItem, EventItem, NewsItem, RoleSpace, StatItem, Trainer, Workshop } from '../models/workshop.model';

export const statsData: StatItem[] = [
  { value: '1200+', label: 'enfants inspirés' },
  { value: '48', label: 'ateliers actifs' },
  { value: '14', label: 'animateurs passionnés' },
  { value: '96%', label: 'parents satisfaits' },
];

export const activitiesData: ActivityItem[] = [];

export const workshopData: Workshop[] = [];

export const trainerData: Trainer[] = [];

export const eventData: EventItem[] = [];

export const newsData: NewsItem[] = [];

export const roleSpacesData: RoleSpace[] = [
  {
    role: 'Visiteur',
    title: 'Découvrir le centre',
    text: 'Explorer les ateliers, les formateurs et les actualités du centre.',
    badge: 'site public',
  },
  {
    role: 'Admin',
    title: 'Gestion du site',
    text: 'Configurer les activités, les ateliers, les nouveautés et les profils du centre.',
    badge: 'espace sécurisé',
  },
];

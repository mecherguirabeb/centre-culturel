import { ActivityItem, EventItem, NewsItem, RoleSpace, StatItem, Trainer, Workshop } from '../models/workshop.model';

export const statsData: StatItem[] = [
  { value: '1200+', label: 'enfants inspirés' },
  { value: '48', label: 'ateliers actifs' },
  { value: '14', label: 'animateurs passionnés' },
  { value: '96%', label: 'parents satisfaits' },
];

const monthMap: Record<string, number> = {
  janvier: 0,
  fevrier: 1,
  février: 1,
  mars: 2,
  avril: 3,
  mai: 4,
  juin: 5,
  juillet: 6,
  aout: 7,
  août: 7,
  septembre: 8,
  octobre: 9,
  novembre: 10,
  decembre: 11,
  décembre: 11,
};

const toComparableDate = (dateText: string) => {
  const text = dateText.trim();
  const frMatch = text.match(/(?:Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)?\s*(\d{1,2})\s+(janvier|fevrier|février|mars|avril|mai|juin|juillet|aout|août|septembre|octobre|novembre|decembre|décembre)\s*(\d{4})?/i);

  if (frMatch) {
    const [, day, monthName, yearText] = frMatch;
    const year = yearText ? Number(yearText) : new Date().getFullYear();
    const month = monthMap[monthName.toLowerCase()] ?? 0;
    return new Date(year, month, Number(day));
  }

  const shortMatch = text.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i);
  if (shortMatch) {
    const [, day, monthName, year] = shortMatch;
    const monthIndex = new Date(`${monthName} 1, ${year}`).getMonth();
    return new Date(Number(year), monthIndex, Number(day));
  }

  const numericMatch = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (numericMatch) {
    const [, day, month, year] = numericMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const parsed = Date.parse(text);
  return Number.isNaN(parsed) ? new Date(0) : new Date(parsed);
};

export const activitiesData: ActivityItem[] = [
  {
    id: 1,
    title: 'hh',
    subtitle: '',
    description: 'ghjkl',
    date: '23/04/2027',
    time: '14:30',
    trainer: 'Rabeb  Mechergui',
    participants: 74,
    capacity: 0,
    location: 'bizerte',
    gallery: [
      '/media/471d986d-7ca4-4dcc-b1df-736c0ea3ec48.jpg',
      '/media/b8f6c30d-86ad-47ac-bbce-a87f7903e768.jpg',
      '/media/a63a90e6-f7ac-44d3-a6c8-65f090f08f15.jpg',
    ],
  },
];

export const workshopData: Workshop[] = [
  {
    id: 1,
    category: 'art',
    title: 'art',
    age: '22-23',
    seats: '10',
    color: 'sunset',
    description: 'hh',
    image: '/media/971bbd33-fd41-4235-a78d-0568a1be0787.jpg',
    backgroundImage: '/media/1f52a57a-92ba-4641-8237-0e970bc9c96f.jpg',
    longDescription: 'hhhh',
  },
];

export const trainerData: Trainer[] = [
  {
    id: 1,
    name: ' Mechergui',
    firstname: 'Rabeb',
    specialty: 'dev',
    workshop: 'dev',
    image: '/media/4554d8df-a147-48fa-86eb-cd4672fc34b2.jpg',
    bio: 'dev',
  },
];

export const eventData: EventItem[] = [
  {
    id: 1,
    title: 'Event',
    date: '23/04/2027',
    time: '14:50',
    type: 'Event ',
    description: ',,',
    trainer: 'Rabeb  Mechergui',
    participants: 9,
    capacity: 33,
    location: 'Bizerte ',
    gallery: [],
  },
];

export const newsData: NewsItem[] = [
  {
    title: 'hi',
    summary: 'hi',
    date: '23/04/2027',
  },
];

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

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
  const frMatch = text.match(/(?:Lundi|Mardi|Mercredi|Jeudi|Vendredi|Samedi|Dimanche)\s+(\d{1,2})\s+(janvier|fevrier|mars|avril|mai|juin|juillet|aout|août|septembre|octobre|novembre|decembre)\s*(\d{4})?/i);

  if (frMatch) {
    const [, day, monthName, yearText] = frMatch;
    const year = yearText ? Number(yearText) : new Date().getFullYear();
    const month = monthMap[monthName.toLowerCase()];
    return new Date(year, month, Number(day));
  }

  const shortMatch = text.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i);
  if (shortMatch) {
    const [, day, monthName, year] = shortMatch;
    const monthIndex = new Date(`${monthName} 1, ${year}`).getMonth();
    return new Date(Number(year), monthIndex, Number(day));
  }

  const parsed = Date.parse(text);
  return Number.isNaN(parsed) ? new Date(0) : new Date(parsed);
};

export const activitiesData: ActivityItem[] = [
  {
    id: 1,
    title: 'Art créatif',
    subtitle: 'Peinture & collage',
    description: 'Des ateliers ludiques pour développer l’imagination et la confiance.',
    date: 'Mercredi 30 septembre',
    time: '16h30 - 18h00',
    trainer: 'Mourad Amine',
    participants: 12,
    capacity: 15,
    location: 'Atelier couleur',
    gallery: [
      'https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    id: 2,
    title: 'Musique',
    subtitle: 'Découverte sonore',
    description: 'Écoute, rythme et expression libre à travers des activités accessibles.',
    date: 'Vendredi 02 octobre',
    time: '17h00 - 18h30',
    trainer: 'Leila Bensaid',
    participants: 10,
    capacity: 12,
    location: 'Salle musique',
    gallery: [
      'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1507838153414-b4b713384a76?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    id: 3,
    title: 'Théâtre',
    subtitle: 'Scène & improvisation',
    description: 'Créer, jouer et s’exprimer avec enthousiasme devant un public bienveillant.',
    date: 'Samedi 10 octobre',
    time: '10h00 - 12h00',
    trainer: 'Sofia Khalfi',
    participants: 14,
    capacity: 16,
    location: 'Salle théâtre',
    gallery: [
      'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    id: 4,
    title: 'Robotique',
    subtitle: 'Code & création',
    description: 'Assembler, tester et imaginer de petits projets technologiques inspirants.',
    date: 'Lundi 14 octobre',
    time: '15h00 - 17h00',
    trainer: 'Yassine Haddad',
    participants: 8,
    capacity: 10,
    location: 'Lab créatif',
    gallery: [
      'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
    ],
  },
];

export const workshopData: Workshop[] = [
  {
    id: 1,
    category: 'Art & créativité',
    title: 'Atelier peinture enfants',
    age: '5 - 10 ans',
    seats: '12 places',
    color: 'sunset',
    description: 'Créer des œuvres colorées avec des techniques simples et ludiques.',
    image: 'https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=900&q=80',
    longDescription: 'Ce parcours permet aux enfants d’explorer les couleurs, les textures et la composition à travers des projets concrets inspirés de la nature, des émotions et de l’imaginaire.',
  },
  {
    id: 2,
    category: 'Musique',
    title: 'Découverte du piano',
    age: '7 - 12 ans',
    seats: '10 places',
    color: 'violet',
    description: 'Initier les enfants au rythme, à la mélodie et à la joie de jouer ensemble.',
    image: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80',
    longDescription: 'Les jeunes apprennent les bases du piano, le rythme et la lecture musicale dans un cadre bienveillant, avec des activités créatives et progressives.',
  },
  {
    id: 3,
    category: 'Théâtre',
    title: 'Expression scénique',
    age: '8 - 14 ans',
    seats: '15 places',
    color: 'forest',
    description: 'Développer la confiance, la créativité et la présence sur scène.',
    image: 'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',
    longDescription: 'Les participants expérimentent la mise en voix, l’improvisation et la création de scènes pour renforcer leur confiance et leur sens artistique.',
  },
  {
    id: 4,
    category: 'Technologie',
    title: 'Robotique créative',
    age: '9 - 15 ans',
    seats: '8 places',
    color: 'blue',
    description: 'Assembler, coder et tester des projets concrets et amusants.',
    image: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80',
    longDescription: 'Les élèves découvrent la logique, la programmation et le design de prototypes simples qui les aident à penser de manière créative et structurée.',
  },
];

export const trainerData: Trainer[] = [
  {
    id: 1,
    name: 'Mourad',
    firstname: 'Amine',
    specialty: 'Peinture et arts visuels',
    workshop: 'Atelier peinture enfants',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80',
    bio: 'Animateur passionné par l’expression visuelle et l’accompagnement des enfants dans leur créativité.',
  },
  {
    id: 2,
    name: 'Bensaid',
    firstname: 'Leila',
    specialty: 'Musique et rythme',
    workshop: 'Découverte du piano',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80',
    bio: 'Former les jeunes à la musique avec douceur, énergie et pédagogie adaptée à chaque niveau.',
  },
  {
    id: 3,
    name: 'Khalfi',
    firstname: 'Sofia',
    specialty: 'Théâtre et expression',
    workshop: 'Expression scénique',
    image: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80',
    bio: 'Aide les participants à trouver leur voix, leur confiance et leur créativité sur scène.',
  },
  {
    id: 4,
    name: 'Haddad',
    firstname: 'Yassine',
    specialty: 'Robotique et numérique',
    workshop: 'Robotique créative',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=600&q=80',
    bio: 'Pédagogue du numérique, il accompagne les enfants dans des projets ludiques et stimulants.',
  },
];

export const eventData: EventItem[] = [
  {
    id: 1,
    title: 'Festival des cultures',
    date: '12 Oct 2026',
    time: '18h30 - 21h00',
    type: 'Événement public',
    description: 'Une soirée festive autour des couleurs, de la musique et des créations locales, ouverte à tous.',
    trainer: 'Équipe Dose d’art',
    participants: 64,
    capacity: 80,
    location: 'Cour centrale du centre',
    gallery: [
      'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    id: 2,
    title: 'Nuit des ateliers',
    date: '20 Oct 2026',
    time: '19h00 - 22h00',
    type: 'Découverte',
    description: 'Une soirée immersive où les visiteurs découvrent les techniques, les ateliers et les artistes du centre.',
    trainer: 'Mourad Amine',
    participants: 38,
    capacity: 45,
    location: 'Hall créatif',
    gallery: [
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    id: 3,
    title: 'Atelier parent-enfant',
    date: '02 Nov 2026',
    time: '10h30 - 12h00',
    type: 'Famille',
    description: 'Un atelier partagé pour créer ensemble, échanger et vivre un moment ludique en famille.',
    trainer: 'Leila Bensaid',
    participants: 20,
    capacity: 25,
    location: 'Studio familles',
    gallery: [
      'https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
    ],
  },
];

export const newsData: NewsItem[] = [
  { title: 'Nouveau parcours créatif pour les enfants', summary: 'Une expérience plus immersive autour de la peinture et de l’imagination.', date: '15 Sept 2026' },
  { title: 'Ouverture d’un atelier musical le samedi', summary: 'Un créneau supplémentaire pour découvrir la musique en famille.', date: '22 Sept 2026' },
  { title: 'Les inscriptions pour l’automne sont ouvertes', summary: 'Plusieurs ateliers disponibles selon les tranches d’âge.', date: '05 Oct 2026' },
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

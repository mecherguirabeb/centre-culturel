export type WorkshopRecord = {
  id: number;
  category: string;
  title: string;
  age: string;
  seats: string;
  color: 'sunset' | 'violet' | 'forest' | 'blue';
  description: string;
  image: string;
  backgroundImage?: string;
  longDescription: string;
  formateur?: string;
};

export type ActivityRecord = {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  date: string;
  time: string;
  trainer: string;
  participants: number;
  capacity: number;
  gallery: string[];
  location: string;
};

export type EventRecord = {
  id: number;
  title: string;
  date: string;
  time: string;
  type: string;
  description: string;
  trainer: string;
  participants: number;
  capacity: number;
  gallery: string[];
  location: string;
  backgroundImage?: string;
};

export type TrainerRecord = {
  id: number;
  name: string;
  firstname: string;
  specialty: string;
  workshop: string;
  image: string;
  bio: string;
};

export type NewsRecord = {
  id: number;
  title: string;
  summary: string;
  date: string;
  badge: string;
  /** Affichée dans la bande défilante de l’accueil */
  featuredInTicker: boolean;
};

export type MemberRecord = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notes: string;
};

export type WorkshopRegistrationRecord = {
  id: number;
  workshopId: number;
  workshopTitle?: string;
  lastName: string;
  firstName: string;
  email: string;
  phone: string;
  parentName: string;
  address: string;
  age: number;
  gender?: string;
  status: string;
  createdAt: string;
};

export type EventRegistrationRecord = {
  id: number;
  eventId: number;
  eventTitle?: string;
  lastName: string;
  firstName: string;
  email: string;
  phone: string;
  parentName: string;
  address: string;
  age: number;
  gender?: string;
  placeCount: number;
  status: string;
  createdAt: string;
};

export type ActivityRegistrationRecord = {
  id: number;
  activityId: number;
  activityTitle?: string;
  lastName: string;
  firstName: string;
  email: string;
  phone: string;
  parentName: string;
  address: string;
  age: number;
  gender?: string;
  status: string;
  createdAt: string;
};

export type SiteContent = {
  workshops: WorkshopRecord[];
  activities: ActivityRecord[];
  events: EventRecord[];
  trainers: TrainerRecord[];
  news: NewsRecord[];
  members: MemberRecord[];
  workshopRegistrations: WorkshopRegistrationRecord[];
  eventRegistrations: EventRegistrationRecord[];
  activityRegistrations: ActivityRegistrationRecord[];
};

export type PublicSitePayload = {
  workshops: WorkshopRecord[];
  activities: ActivityRecord[];
  events: EventRecord[];
  trainers: TrainerRecord[];
  news: NewsRecord[];
  tickerNews: NewsRecord[];
};

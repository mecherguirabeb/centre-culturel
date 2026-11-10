export interface Workshop {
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
}

export interface StatItem {
  value: string;
  label: string;
}

export interface EventItem {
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
}

export interface RoleSpace {
  role: string;
  title: string;
  text: string;
  badge: string;
}

export interface Trainer {
  id: number;
  name: string;
  firstname: string;
  specialty: string;
  workshop: string;
  image: string;
  bio: string;
}

export interface ActivityItem {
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
}

export interface NewsItem {
  title: string;
  summary: string;
  date: string;
}

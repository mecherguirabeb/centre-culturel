export interface Workshop {
  id?: number;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
  price: number;
  image?: string;
  createdAt?: string;
  updatedAt?: string;
}

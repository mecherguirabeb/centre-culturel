import { API_URL } from './api-url';

export function toAbsoluteMedia(value: any): any {
  if (typeof value === 'string') {
    if (!value) return '';
    if (value.startsWith('data:') || value.startsWith('blob:')) {
      return value;
    }
    if (value.startsWith('http://') || value.startsWith('https://')) {
      if (value.includes('localhost:3000')) {
        return value.replace(/https?:\/\/localhost:3000/, API_URL);
      }
      return value;
    }
    const cleanPath = value.startsWith('/') ? value : `/media/${value}`;
    return `${API_URL}${cleanPath}`;
  }
  if (Array.isArray(value)) {
    return value.map(toAbsoluteMedia);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toAbsoluteMedia(entry)])
    );
  }
  return value;
}

export function toServerMedia(value: any): any {
  if (typeof value === 'string') {
    if (!value) return '';
    if (value.startsWith('data:') || value.startsWith('blob:')) {
      return value;
    }
    // Retire le domaine API pour stocker un chemin relatif propre (/media/...)
    let path = value.replace(/^https?:\/\/[^\/]+/, '');
    if (path.startsWith('/media/')) {
      return path;
    }
    if (/^[a-f0-9-]+\.(jpg|png|gif|webp)$/i.test(path)) {
      return `/media/${path}`;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(toServerMedia);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toServerMedia(entry)])
    );
  }
  return value;
}

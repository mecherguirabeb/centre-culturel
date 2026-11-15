import { API_URL } from './api-url';

const MEDIA_PREFIX = '/media/';
const ABSOLUTE_MEDIA_PREFIX = `${API_URL}${MEDIA_PREFIX}`;

/**
 * Les visuels sont enregistrés en chemin relatif au serveur d’images (`/media/<clé>`) pour
 * survivre à un changement d’hébergement. Le front tourne sur une autre origine : on absolute.
 */
export function toAbsoluteMedia(value: any): any {
  return rewriteMedia(value, MEDIA_PREFIX, (path) => {
    // Si l'URL contient localhost:3000, la nettoyer pour la router vers l'API de prod
    if (path.includes('localhost:3000')) {
      path = path.replace(/https?:\/\/localhost:3000/, '');
    }
    // Si l'URL est déjà absolue (commence par http), la retourner telle quelle
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    // S'assurer qu'il n'y a pas de double slash
    const cleanPath = path.replace(/\/+/g, '/');
    return `${API_URL}${cleanPath}`;
  });
}

/** Inverse de `toAbsoluteMedia`, pour renvoyer au serveur exactement ce qu’il a stocké. */
export function toServerMedia(value: any): any {
  return rewriteMedia(value, ABSOLUTE_MEDIA_PREFIX, (path) => path.slice(API_URL.length));
}

function rewriteMedia(value: any, match: string, swap: (path: string) => string): any {
  if (typeof value === 'string') {
    // Si la valeur contient localhost:3000, la remplacer par l'API URL en production
    if (value.includes('localhost:3000')) {
      value = value.replace(/https?:\/\/localhost:3000/, API_URL);
    }

    const isMediaPath =
      value.startsWith('/media/') ||
      value.startsWith(`${API_URL}/media/`) ||
      /^[a-f0-9-]+\.(jpg|png|gif|webp)$/i.test(value);

    if (isMediaPath) {
      if (value.includes(API_URL)) {
        const path = value.replace(API_URL, '');
        return swap(path);
      }
      if (value.startsWith('http')) {
        return value;
      }
      return swap(value);
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => rewriteMedia(entry, match, swap));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, rewriteMedia(entry, match, swap)])
    );
  }
  return value;
}

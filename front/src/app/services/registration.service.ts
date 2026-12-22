import { Injectable } from '@angular/core';
import { API_URL } from '../api-url';

export type RegistrationKind = 'workshops' | 'events' | 'activities';

export class RegistrationConflictError extends Error {
  constructor(kind: RegistrationKind) {
    const label = kind === 'events' ? 'cet événement' : kind === 'activities' ? 'cette activité' : 'cet atelier';
    super(`Une inscription identique a déjà été enregistrée pour ${label}.`);
  }
}

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  async register(kind: RegistrationKind, id: number, payload: Record<string, unknown>): Promise<{ pdfUrl: string | null }> {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 30_000) : null;

    let response: Response;
    try {
      response = await fetch(`${API_URL}/${kind}/${id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller?.signal,
      });
    } finally {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    }

    if (response.status === 409) {
      throw new RegistrationConflictError(kind);
    }

    if (!response.ok) {
      throw new Error('Erreur lors de l’inscription');
    }

    const result = await response.json();
    const pdfPath = result?.pdf?.path;
    
    if (pdfPath) {
      // Extraire le nom du fichier à partir du chemin
      const fileName = String(pdfPath).split('/').pop() || '';
      
      // Déterminer le type d'inscription pour construire le bon endpoint
      const endpoint = kind === 'events' ? 'events' : kind === 'activities' ? 'activities' : 'workshops';
      
      // Construire l'URL complète vers le endpoint de PDF
      const baseUrl = API_URL.replace(/\/+$/, '');
      const pdfUrl = String(pdfPath).startsWith('http')
        ? String(pdfPath)
        : `${baseUrl}/storage/pdfs/${endpoint}/${fileName}`;
      return { pdfUrl };
    }
    
    return { pdfUrl: null };
  }
}
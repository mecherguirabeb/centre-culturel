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
    const response = await fetch(`${API_URL}/${kind}/${id}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.status === 409) {
      throw new RegistrationConflictError(kind);
    }

    if (!response.ok) {
      throw new Error('Erreur lors de l’inscription');
    }

    const result = await response.json();
    return { pdfUrl: result?.pdf?.path ? `${API_URL}${result.pdf.path}` : null };
  }
}
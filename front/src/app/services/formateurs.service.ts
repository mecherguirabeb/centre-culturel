import { Injectable, computed, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, type Observable } from 'rxjs';
import { API_URL } from '../api-url';

export interface Formateur {
  id: number;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class FormateursService {
  private readonly http = inject(HttpClient);

  private formateursState = signal<Formateur[]>([]);
  private loadingState = signal(false);

  readonly formateurs = this.formateursState.asReadonly();
  readonly loading = this.loadingState.asReadonly();

  constructor() {
    this.loadFormateurs();
  }

  async loadFormateurs() {
    this.loadingState.set(true);
    try {
      const formateurs = await firstValueFrom<Formateur[]>(
        this.http.get<Formateur[]>(`${API_URL}/workshops/formateurs`)
      );
      this.formateursState.set(formateurs);
    } catch (error) {
      console.error('Failed to load formateurs', error);
    } finally {
      this.loadingState.set(false);
    }
  }

  getFormateurLabel(formateur: Formateur | null | undefined): string {
    if (!formateur) return '';
    return `${formateur.firstName} ${formateur.lastName}`;
  }

  getFormateurOptions(): { id: number; label: string }[] {
    return this.formateurs().map(formateur => ({
      id: formateur.id,
      label: this.getFormateurLabel(formateur)
    }));
  }
}
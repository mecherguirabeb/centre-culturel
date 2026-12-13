import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import { RegistrationConflictError, RegistrationService } from '../../../services/registration.service';

@Component({
  selector: 'app-event-signup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="signup-backdrop" (click)="closed.emit()">
      <div class="signup-modal signup-modal--event" role="dialog" aria-modal="true" aria-label="Participation à un événement" (click)="$event.stopPropagation()">
        <button class="signup-close" type="button" aria-label="Fermer" (click)="closed.emit()">×</button>

        <div class="signup-head" *ngIf="!submitted">
          <span class="modal-tag">Participation événement</span>
          <h3>{{ event?.title }}</h3>
          <p>Réservez vos places pour ce rendez-vous. Aucune adresse n’est demandée pour un événement.</p>
        </div>

        <form class="signup-form" *ngIf="!submitted" (ngSubmit)="submit()" #eventForm="ngForm">
          <div class="form-grid">
            <label class="form-field">
              <span>Nom</span>
              <input type="text" name="lastName" [(ngModel)]="form.lastName" required autocomplete="family-name" />
            </label>

            <label class="form-field">
              <span>Prénom</span>
              <input type="text" name="firstName" [(ngModel)]="form.firstName" required autocomplete="given-name" />
            </label>

            <label class="form-field">
              <span>Numéro de téléphone</span>
              <input type="tel" name="phone" [(ngModel)]="form.phone" required autocomplete="tel" placeholder="+216 …" />
            </label>

            <label class="form-field">
              <span>Âge du participant</span>
              <input type="number" name="age" [(ngModel)]="form.age" min="1" max="120" required (ngModelChange)="onAgeChange()" />
            </label>

            <label class="form-field">
              <span>Genre</span>
              <select name="gender" [(ngModel)]="form.gender" required>
                <option value="">-- Sélectionner --</option>
                <option value="female">Fille</option>
                <option value="male">Garçon</option>
              </select>
            </label>

            <div class="form-field">
              <span id="places-label">Nombre de places</span>
              <div class="stepper" role="group" aria-labelledby="places-label">
                <button type="button" (click)="changePlaces(-1)" [disabled]="form.placeCount <= 1" aria-label="Retirer une place">−</button>
                <input type="number" name="placeCount" [(ngModel)]="form.placeCount" min="1" [max]="maxPlaces" required aria-label="Nombre de places" />
                <button type="button" (click)="changePlaces(1)" [disabled]="form.placeCount >= maxPlaces" aria-label="Ajouter une place">+</button>
              </div>
              <span class="hint">{{ remaining }} place{{ remaining > 1 ? 's' : '' }} disponible{{ remaining > 1 ? 's' : '' }}</span>
            </div>

            <p class="form-note" *ngIf="needsParent">
              <span aria-hidden="true">✦</span>
              Le participant a moins de 15 ans : le nom du parent ou tuteur est obligatoire.
            </p>

            <label class="form-field full-width" *ngIf="needsParent">
              <span>Nom du parent / tuteur</span>
              <input type="text" name="parentName" [(ngModel)]="form.parentName" required />
            </label>
          </div>

          <p class="inline-alert" *ngIf="alertMessage" [class.error]="alertType === 'error'" [class.success]="alertType === 'success'">
            {{ alertMessage }}
          </p>

          <div class="signup-actions">
            <button class="ghost-btn" type="button" (click)="closed.emit()">Annuler</button>
            <button class="primary-btn gold" type="submit" [disabled]="!eventForm.form.valid || submitting">
              {{ submitting ? 'Enregistrement…' : 'Réserver mes places' }}
            </button>
          </div>
        </form>

        <div class="success-panel" *ngIf="submitted">
          <span class="success-mark" aria-hidden="true">✓</span>
          <h4>Places réservées</h4>
          <p>{{ form.placeCount }} place{{ form.placeCount > 1 ? 's' : '' }} pour <strong>{{ event?.title }}</strong>. À très bientôt !</p>
          <iframe *ngIf="pdfPreviewUrl" class="pdf-preview" [src]="pdfPreviewUrl" title="Confirmation de participation en PDF"></iframe>
          <p *ngIf="!pdfUrl">Le PDF de confirmation n’est pas disponible pour le moment.</p>
          <div class="success-actions">
            <button class="pdf-link" type="button" *ngIf="pdfUrl" (click)="downloadPdf()" [disabled]="downloadingPdf">
              {{ downloadingPdf ? 'Téléchargement…' : 'Télécharger le PDF' }}
            </button>
            <button class="ghost-btn" type="button" (click)="closed.emit()">Retour au site</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class EventSignupComponent {
  private readonly registrations = inject(RegistrationService);
  private readonly sanitizer = inject(DomSanitizer);

  @Input() event: any = null;
  @Output() closed = new EventEmitter<void>();

  form = { lastName: '', firstName: '', phone: '', age: null as number | null, gender: '', placeCount: 1, parentName: '' };
  submitting = false;
  submitted = false;
  downloadingPdf = false;
  alertMessage = '';
  alertType: 'success' | 'error' = 'success';
  pdfUrl: string | null = null;
  pdfPreviewUrl: SafeResourceUrl | null = null;

  get remaining(): number {
    const capacity = Number(this.event?.capacity ?? 0);
    const participants = Number(this.event?.participants ?? 0);
    return Math.max(1, capacity - participants);
  }

  get maxPlaces(): number {
    return Math.max(1, this.remaining);
  }

  get needsParent(): boolean {
    return this.form.age !== null && Number(this.form.age) > 0 && Number(this.form.age) < 15;
  }

  onAgeChange(): void {
    if (!this.needsParent) {
      this.form.parentName = '';
    }
  }

  changePlaces(delta: number): void {
    this.form.placeCount = Math.min(this.maxPlaces, Math.max(1, Number(this.form.placeCount || 1) + delta));
  }

  async downloadPdf(): Promise<void> {
    if (!this.pdfUrl || typeof window === 'undefined' || this.downloadingPdf) return;
    this.downloadingPdf = true;
    try {
      const response = await fetch(this.pdfUrl);
      if (!response.ok) throw new Error('PDF fetch failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `participation-evenement-${this.event?.id ?? 'confirmation'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      window.open(this.pdfUrl, '_blank', 'noopener');
      this.closed.emit();
    } finally {
      this.downloadingPdf = false;
    }
  }

  async submit(): Promise<void> {
    if (!this.event || this.submitting) return;

    this.submitting = true;
    this.alertMessage = '';

    try {
      const result = await this.registrations.register('events', Number(this.event.id), {
        lastName: this.form.lastName,
        firstName: this.form.firstName,
        phone: this.form.phone,
        age: Number(this.form.age),
        gender: this.form.gender,
        placeCount: Math.min(this.maxPlaces, Math.max(1, Number(this.form.placeCount) || 1)),
        parentName: this.needsParent ? this.form.parentName : '',
      });
      this.pdfUrl = result.pdfUrl;
      // Créer une URL de données pour l'iframe
      this.pdfPreviewUrl = result.pdfUrl ? 
        this.sanitizer.bypassSecurityTrustResourceUrl(`${result.pdfUrl}#view=FitH&toolbar=0&navpanes=0&scrollbar=0`) : 
        null;
      this.submitted = true;
    } catch (error) {
      this.alertType = 'error';
      this.alertMessage =
        error instanceof RegistrationConflictError
          ? error.message
          : 'Une erreur est survenue lors de la réservation. Merci de réessayer.';
    } finally {
      this.submitting = false;
    }
  }
}

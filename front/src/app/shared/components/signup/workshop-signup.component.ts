import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';
import { RegistrationConflictError, RegistrationService } from '../../../services/registration.service';

@Component({
  selector: 'app-workshop-signup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="signup-backdrop" (click)="closed.emit()">
      <div class="signup-modal" role="dialog" aria-modal="true" aria-label="Inscription à un atelier" (click)="$event.stopPropagation()">
        <button class="signup-close" type="button" aria-label="Fermer" (click)="closed.emit()">×</button>

        <div class="signup-head" *ngIf="!submitted">
          <span class="modal-tag">Inscription atelier</span>
          <h3>{{ workshop?.title }}</h3>
          <p>Une place pour créer, apprendre et partager en atelier. Merci de compléter les coordonnées du participant.</p>
        </div>

        <form class="signup-form" *ngIf="!submitted" (ngSubmit)="submit()" #workshopForm="ngForm">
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

            <label class="form-field full-width">
              <span>Adresse</span>
              <input type="text" name="address" [(ngModel)]="form.address" required autocomplete="street-address" placeholder="Ville, rue…" />
              <span class="hint">Demandée pour les inscriptions en atelier uniquement.</span>
            </label>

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
            <button class="primary-btn" type="submit" [disabled]="!workshopForm.form.valid || submitting">
              {{ submitting ? 'Enregistrement…' : 'S’inscrire à l’atelier' }}
            </button>
          </div>
        </form>

        <div class="success-panel" *ngIf="submitted">
          <span class="success-mark" aria-hidden="true">✓</span>
          <h4>Inscription enregistrée</h4>
          <p>Votre place pour <strong>{{ workshop?.title }}</strong> est réservée. Présentez la confirmation à l’accueil.</p>
          <iframe *ngIf="pdfPreviewUrl" class="pdf-preview" [src]="pdfPreviewUrl" title="Confirmation d’inscription en PDF"></iframe>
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
export class WorkshopSignupComponent {
  private readonly registrations = inject(RegistrationService);
  private readonly sanitizer = inject(DomSanitizer);

  @Input() workshop: any = null;
  @Output() closed = new EventEmitter<void>();

  form = { lastName: '', firstName: '', phone: '', age: null as number | null, gender: '', address: '', parentName: '' };
  submitting = false;
  submitted = false;
  downloadingPdf = false;
  alertMessage = '';
  alertType: 'success' | 'error' = 'success';
  pdfUrl: string | null = null;
  pdfPreviewUrl: SafeResourceUrl | null = null;

  get needsParent(): boolean {
    return this.form.age !== null && Number(this.form.age) > 0 && Number(this.form.age) < 15;
  }

  onAgeChange(): void {
    if (!this.needsParent) {
      this.form.parentName = '';
    }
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
      link.download = `inscription-atelier-${this.workshop?.id ?? 'confirmation'}.pdf`;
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
    if (!this.workshop || this.submitting) return;

    this.submitting = true;
    this.alertMessage = '';

    try {
      const result = await this.registrations.register('workshops', Number(this.workshop.id), {
        lastName: this.form.lastName,
        firstName: this.form.firstName,
        phone: this.form.phone,
        age: Number(this.form.age),
        gender: this.form.gender,
        address: this.form.address,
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
          : 'Une erreur est survenue lors de l’inscription. Merci de réessayer.';
    } finally {
      this.submitting = false;
    }
  }
}

import { CommonModule } from '@angular/common';
import { Component, forwardRef, Input, OnInit, inject, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { FormateursService, Formateur } from '../../../services/formateurs.service';

@Component({
  selector: 'app-formateur-select',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="formateur-select">
      <label>
        <span>Formateur</span>
        <div class="select-wrapper">
          <div class="selected-value" [class.placeholder]="!selectedFormateurId">
            {{ selectedFormateurId ? getSelectedLabel() : '-- Sélectionner un formateur --' }}
          </div>
          <div class="dropdown-arrow">▼</div>
          <select 
            [id]="id" 
            [name]="id"
            [required]="required"
            [(ngModel)]="selectedFormateurId"
            (ngModelChange)="onFormateurChange($event)"
          >
            <option value="">-- Sélectionner un formateur --</option>
            <option 
              *ngFor="let formateur of formateursService.formateurs()" 
              [value]="formateur.id"
            >
              {{ formateursService.getFormateurLabel(formateur) }}
            </option>
            <option value="manual">-- Saisir manuellement --</option>
          </select>
        </div>
      </label>

      <div class="manual-input" *ngIf="selectedFormateurId === 'manual'">
        <label>
          <span>Nom du formateur</span>
          <input 
            type="text" 
            [(ngModel)]="manualFormateurName" 
            placeholder="Entrez le nom du formateur"
          />
        </label>
      </div>
    </div>
  `,
  styles: [
    `
      .formateur-select { display: flex; flex-direction: column; gap: 8px; }
      .select-wrapper { position: relative; }
      select { 
        width: 100%; 
        border: 1px solid rgba(45,127,131,0.2); 
        border-radius: 14px; 
        padding: 12px 14px; 
        font: inherit; 
        background: white;
        color: #2d7f83;
        font-weight: 700;
        appearance: none;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%232d7f83' d='M10.293.293L6 4.586 1.707.293A1 1 0 00.293 1.707l5 5a1 1 0 001.414 0l5-5a1 1 0 10-1.414-1.414z'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 12px center;
        padding-right: 40px;
      }
      select:focus { outline: none; border-color: #2d7f83; box-shadow: 0 0 0 2px rgba(45,127,131,0.2); }
      .manual-input { margin-top: 12px; }
      .manual-input label { display: flex; flex-direction: column; gap: 8px; color: #2d7f83; font-weight: 700; }
      .manual-input input { 
        border: 1px solid rgba(45,127,131,0.2); 
        border-radius: 14px; 
        padding: 12px 14px; 
        font: inherit; 
        background: white;
      }
      .manual-input input:focus { outline: none; border-color: #2d7f83; box-shadow: 0 0 0 2px rgba(45,127,131,0.2); }
    `,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormateurSelectComponent),
      multi: true,
    },
  ],
})
export class FormateurSelectComponent implements ControlValueAccessor, OnInit {
  @Input() id = 'formateur';
  @Input() required = false;

  selectedFormateurId: string | number = '';
  manualFormateurName = '';

  readonly formateursService = inject(FormateursService);

  onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  ngOnInit(): void {
    // Charger les formateurs au démarrage du composant
    if (this.formateursService.formateurs().length === 0) {
      this.formateursService.loadFormateurs();
    }
  }

  getSelectedLabel(): string {
    if (this.selectedFormateurId === 'manual') {
      return this.manualFormateurName || '-- Saisir manuellement --';
    }

    const formateur = this.formateursService.formateurs().find(
      f => String(f.id) === String(this.selectedFormateurId)
    );
    return formateur
      ? this.formateursService.getFormateurLabel(formateur)
      : '-- Sélectionner un formateur --';
  }

  onFormateurChange(value: string | number | Event) {
    const selectedValue = typeof value === 'string' || typeof value === 'number' ? value : (value.target as HTMLSelectElement).value;
    this.selectedFormateurId = selectedValue;

    if (selectedValue === 'manual') {
      // Si l'utilisateur choisit de saisir manuellement, utiliser la valeur manuelle
      this.onChange(this.manualFormateurName);
    } else if (selectedValue) {
      // Si un formateur est sélectionné, trouver son nom complet
      const formateur = this.formateursService.formateurs().find(f => f.id === selectedValue);
      if (formateur) {
        this.onChange(this.formateursService.getFormateurLabel(formateur));
      }
    } else {
      // Si aucune sélection, envoyer une valeur vide
      this.onChange('');
    }

    this.onTouched();
  }

  writeValue(value: string): void {
    // Vérifier si la valeur correspond à un formateur existant
    const formateur = this.formateursService.formateurs().find(f => 
      this.formateursService.getFormateurLabel(f) === value
    );

    if (formateur) {
      this.selectedFormateurId = formateur.id;
      this.manualFormateurName = '';
    } else if (value) {
      // Si la valeur n'est pas un formateur existant, considérer comme une saisie manuelle
      this.selectedFormateurId = 'manual';
      this.manualFormateurName = value;
    } else {
      // Valeur vide
      this.selectedFormateurId = '';
      this.manualFormateurName = '';
    }
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    // Gérer l'état désactivé si nécessaire
  }
}
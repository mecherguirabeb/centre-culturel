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
        <div class="select-wrapper" (click)="toggleDropdown()" (blur)="closeDropdown()">
          <div class="selected-value" [class.placeholder]="!selectedFormateurId">
            {{ selectedFormateurId ? getSelectedLabel() : '-- Sélectionner un formateur --' }}
          </div>
          <div class="dropdown-arrow">▼</div>
        </div>
      </label>

      <div class="dropdown-menu" *ngIf="showDropdown">
        <div class="dropdown-item" (click)="selectFormateur('')">
          -- Sélectionner un formateur --
        </div>
        <div 
          *ngFor="let formateur of formateursService.formateurs()"
          class="dropdown-item" 
          [class.selected]="selectedFormateurId === formateur.id"
          (click)="selectFormateur(formateur.id)"
        >
          {{ formateursService.getFormateurLabel(formateur) }}
        </div>
        <div class="dropdown-item" (click)="selectFormateur('manual')">
          -- Saisir manuellement --
        </div>
      </div>

      <div class="manual-input" *ngIf="selectedFormateurId === 'manual'">
        <label>
          <span>Nom du formateur</span>
          <input
            type="text"
            [(ngModel)]="manualFormateurName"
            placeholder="Entrez le nom du formateur"
            (ngModelChange)="onManualInputChange($event)"
          />
        </label>
      </div>
    </div>
  `,
  styles: [
    `
      .formateur-select { display: flex; flex-direction: column; gap: 8px; }
      .select-wrapper { 
        position: relative; 
        border: 1px solid rgba(45,127,131,0.2);
        border-radius: 14px;
        padding: 12px 14px;
        font: inherit;
        background: white;
        color: #2d7f83;
        font-weight: 700;
        display: flex;
        justify-content: space-between;
        align-items: center;
        cursor: pointer;
      }
      .select-wrapper:focus { outline: none; border-color: #2d7f83; box-shadow: 0 0 0 2px rgba(45,127,131,0.2); }
      .selected-value { flex-grow: 1; }
      .placeholder { color: #999; }
      .dropdown-arrow { color: #2d7f83; }
      .dropdown-menu {
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: white;
        border: 1px solid rgba(45,127,131,0.2);
        border-radius: 14px;
        margin-top: 4px;
        z-index: 1000;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        max-height: 300px;
        overflow-y: auto;
      }
      .dropdown-item {
        padding: 12px 14px;
        cursor: pointer;
        border-bottom: 1px solid rgba(45,127,131,0.1);
      }
      .dropdown-item:last-child { border-bottom: none; }
      .dropdown-item.selected { background-color: rgba(45,127,131,0.1); }
      .dropdown-item:hover { background-color: rgba(45,127,131,0.05); }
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
      useExisting: forwardRef(() => FormateurSelectImprovedComponent),
      multi: true,
    },
  ],
})
export class FormateurSelectImprovedComponent implements ControlValueAccessor, OnInit {
  @Input() id = 'formateur';
  @Input() required = false;

  selectedFormateurId: string | number = '';
  manualFormateurName = '';
  showDropdown = signal(false);

  readonly formateursService = inject(FormateursService);

  onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  ngOnInit(): void {
    // Charger les formateurs au démarrage du composant
    if (this.formateursService.formateurs().length === 0) {
      this.formateursService.loadFormateurs();
    }
  }

  toggleDropdown() {
    this.showDropdown.set(!this.showDropdown());
  }

  closeDropdown() {
    this.showDropdown.set(false);
  }

  selectFormateur(value: string | number) {
    this.selectedFormateurId = value;
    this.showDropdown.set(false);

    if (value === 'manual') {
      // Si l'utilisateur choisit de saisir manuellement, utiliser la valeur manuelle
      this.onChange(this.manualFormateurName);
    } else if (value) {
      // Si un formateur est sélectionné, trouver son nom complet
      const formateur = this.formateursService.formateurs().find(f => f.id === value);
      if (formateur) {
        this.onChange(this.formateursService.getFormateurLabel(formateur));
      }
    } else {
      // Si aucune sélection, envoyer une valeur vide
      this.onChange('');
    }

    this.onTouched();
  }

  getSelectedLabel(): string {
    if (this.selectedFormateurId === 'manual') {
      return this.manualFormateurName;
    }

    const formateur = this.formateursService.formateurs().find(f => f.id === this.selectedFormateurId);
    return formateur ? this.formateursService.getFormateurLabel(formateur) : '';
  }

  onManualInputChange(value: string) {
    this.manualFormateurName = value;
    this.onChange(value);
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

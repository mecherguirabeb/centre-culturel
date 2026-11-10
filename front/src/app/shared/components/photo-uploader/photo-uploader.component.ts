import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { SiteContentStore } from '../../../services/site-content.store';

const UPLOADABLE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-photo-uploader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="uploader">
      <div
        class="dropzone"
        [class.dragover]="dragOver"
        [class.busy]="uploading"
        (dragover)="onDragOver($event)"
        (dragleave)="dragOver = false"
        (drop)="onDrop($event)"
        (click)="picker.click()"
        (keydown.enter)="picker.click()"
        role="button"
        tabindex="0"
        aria-label="Ajouter des photos"
      >
        <input #picker type="file" accept="image/jpeg,image/png,image/gif,image/webp" multiple hidden (change)="onPick($event)" />
        <span class="dropzone-icon" aria-hidden="true">📷</span>
        <strong>{{ uploading ? status : 'Glissez vos photos ici ou cliquez pour parcourir' }}</strong>
        <span class="dropzone-hint">Plusieurs fichiers acceptés · JPEG, PNG, GIF, WEBP · 10 Mo max par photo</span>
      </div>

      <p class="uploader-error" *ngIf="error" role="alert">{{ error }}</p>

      <div class="uploader-grid" *ngIf="photos.length">
        <figure class="uploader-item" *ngFor="let photo of photos; let i = index" [class.cover]="i === 0">
          <img [src]="photo" [alt]="'Photo ' + (i + 1)" />
          <span class="cover-badge" *ngIf="i === 0">Couverture</span>
          <div class="uploader-tools">
            <button type="button" *ngIf="i !== 0" (click)="makeCover(i)" title="Définir comme couverture" aria-label="Définir comme couverture">★</button>
            <button type="button" *ngIf="i > 0" (click)="move(i, -1)" title="Déplacer vers la gauche" aria-label="Déplacer vers la gauche">‹</button>
            <button type="button" *ngIf="i < photos.length - 1" (click)="move(i, 1)" title="Déplacer vers la droite" aria-label="Déplacer vers la droite">›</button>
            <button type="button" class="remove" (click)="remove(i)" title="Retirer la photo" aria-label="Retirer la photo">×</button>
          </div>
        </figure>
      </div>

      <p class="uploader-count" *ngIf="photos.length">
        {{ photos.length }} photo{{ photos.length > 1 ? 's' : '' }} · la première sert de couverture sur les cartes et la page détail.
      </p>
      <p class="uploader-count" *ngIf="!photos.length">Aucune photo pour le moment : ajoutez-en au moins une pour illustrer la fiche.</p>
    </div>
  `,
  styles: [
    `
      :host { display: block; grid-column: 1 / -1; }
      .uploader { display: grid; gap: 12px; }
      .dropzone { display: grid; justify-items: center; gap: 6px; padding: 26px 18px; text-align: center; background: var(--tint, #e6f3f1); border: 2px dashed #9fc4bf; border-radius: 16px; cursor: pointer; transition: border-color .2s ease, background-color .2s ease, transform .2s ease; }
      .dropzone:hover, .dropzone.dragover { border-color: var(--teal, #2f8782); background: #dcefec; }
      .dropzone.dragover { transform: scale(1.01); }
      .dropzone.busy { cursor: progress; opacity: .8; }
      .dropzone-icon { font-size: 1.8rem; }
      .dropzone strong { color: var(--teal-deep, #1f5e5a); font-size: .98rem; }
      .dropzone-hint { color: var(--muted, #455f5c); font-size: .8rem; font-weight: 600; }
      .uploader-error { margin: 0; padding: 10px 14px; background: #fde8e4; border: 1px solid #d9705f; border-radius: 12px; color: #8a2a1c; font-weight: 700; font-size: .88rem; }
      .uploader-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px; }
      .uploader-item { position: relative; margin: 0; overflow: hidden; aspect-ratio: 1 / 1; border-radius: 14px 5px 14px 5px; border: 2px solid transparent; background: #fff; box-shadow: 0 8px 20px rgba(18,49,47,.12); }
      .uploader-item.cover { border-color: var(--gold, #d6b25e); }
      .uploader-item img { width: 100%; height: 100%; object-fit: cover; }
      .cover-badge { position: absolute; left: 8px; top: 8px; padding: 3px 10px; background: var(--gold, #d6b25e); color: #12312f; border-radius: 999px; font-size: .68rem; font-weight: 800; letter-spacing: .04em; }
      .uploader-tools { position: absolute; inset: auto 0 0 0; display: flex; justify-content: center; gap: 6px; padding: 8px 6px; background: linear-gradient(transparent, rgba(13,56,53,.85)); opacity: 0; transition: opacity .2s ease; }
      .uploader-item:hover .uploader-tools, .uploader-item:focus-within .uploader-tools { opacity: 1; }
      .uploader-tools button { width: 30px; height: 30px; display: grid; place-items: center; border: none; border-radius: 9px; background: rgba(255,253,247,.94); color: #12312f; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background-color .15s ease, transform .15s ease; }
      .uploader-tools button:hover { background: var(--gold, #d6b25e); transform: translateY(-1px); }
      .uploader-tools button.remove:hover { background: #d9705f; color: #fff; }
      .uploader-count { margin: 0; color: var(--muted, #455f5c); font-size: .84rem; font-weight: 600; }
      @media (hover: none) { .uploader-tools { opacity: 1; } }
    `,
  ],
})
export class PhotoUploaderComponent {
  private readonly store = inject(SiteContentStore);

  @Input() photos: string[] = [];
  @Output() photosChange = new EventEmitter<string[]>();

  uploading = false;
  status = '';
  error = '';
  dragOver = false;

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = true;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver = false;
    void this.addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    void this.addFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  private async addFiles(files: File[]): Promise<void> {
    if (!files.length || this.uploading) return;

    this.error = '';
    const rejected = files.map((file) => this.reject(file)).find(Boolean);
    if (rejected) {
      this.error = rejected;
      return;
    }

    this.uploading = true;
    const added: string[] = [];

    for (let i = 0; i < files.length; i++) {
      this.status = `Envoi de la photo ${i + 1} / ${files.length}…`;
      try {
        added.push(await this.store.uploadImage(files[i]));
      } catch {
        this.error = `« ${files[i].name} » n’a pas pu être envoyée. Les autres photos sont conservées.`;
      }
    }

    if (added.length) {
      this.photos = [...this.photos, ...added];
      this.photosChange.emit(this.photos);
    }

    this.uploading = false;
    this.status = '';
  }

  private reject(file: File): string {
    if (!UPLOADABLE_IMAGE_TYPES.includes(file.type)) {
      return `« ${file.name} » n’est pas une image prise en charge. Utilisez un JPEG, PNG, GIF ou WEBP.`;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return `« ${file.name} » dépasse 10 Mo.`;
    }
    return '';
  }

  remove(index: number): void {
    this.photos = this.photos.filter((_, i) => i !== index);
    this.photosChange.emit(this.photos);
  }

  makeCover(index: number): void {
    const next = [...this.photos];
    const [cover] = next.splice(index, 1);
    this.photos = [cover, ...next];
    this.photosChange.emit(this.photos);
  }

  move(index: number, delta: number): void {
    const target = index + delta;
    if (target < 0 || target >= this.photos.length) return;
    const next = [...this.photos];
    [next[index], next[target]] = [next[target], next[index]];
    this.photos = next;
    this.photosChange.emit(this.photos);
  }
}
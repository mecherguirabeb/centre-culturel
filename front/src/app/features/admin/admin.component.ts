import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ChangeDetectorRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { StatsComponent } from './stats/stats.component';
import {
  Member,
  MemberScope,
  MemberTarget,
  SiteMembersStore,
} from '../../services/site-members.store';
import { SiteContentStore } from '../../services/site-content.store';
import { PhotoUploaderComponent } from '../../shared/components/photo-uploader/photo-uploader.component';
import { uniquePhotos } from '../../shared/media-photos';

type ContentSection = 'workshops' | 'activities' | 'events' | 'trainers' | 'news' | 'members' | 'stats';

type ContentState = Record<Exclude<ContentSection, 'stats'>, any[]>;

type AdminDraft = {
  id?: number;
  category?: string;
  title?: string;
  age?: string;
  seats?: string;
  color?: 'sunset' | 'violet' | 'forest' | 'blue';
  description?: string;
  image?: string;
  cover?: string;
  backgroundImage?: string;
  longDescription?: string;
  subtitle?: string;
  date?: string;
  time?: string;
  trainer?: string;
  participants?: number;
  capacity?: number;
  galleryInput?: string;
  gallery?: string[];
  location?: string;
  type?: string;
  name?: string;
  firstname?: string;
  specialty?: string;
  workshop?: string;
  bio?: string;
  badge?: string;
  summary?: string;
  featuredInTicker?: boolean;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  notes?: string;
};

type ConfirmAction = {
  title: string;
  message: string;
  confirmText: string;
  kind: 'primary' | 'danger';
  action: () => Promise<void> | void;
};

type MemberDraft = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  parentName: string;
  gender: string;
  address: string;
  age: number;
  placeCount: number;
  notes: string;
  status: string;
  refId: number;
};

const createEmptyMemberDraft = (): MemberDraft => ({
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  parentName: '',
  gender: '',
  address: '',
  age: 0,
  placeCount: 1,
  notes: '',
  status: 'pending',
  refId: 0,
});

/** Le serveur média refuse ce qui n’est pas une photo ; on filtre avant l’envoi. */
const UPLOADABLE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, StatsComponent, PhotoUploaderComponent],
  template: `
    <section class="login-page" *ngIf="!isAuthenticated">
      <div class="login-card">
        <div class="login-brand">
          <img class="brand-mark" src="/assets/logo-dose-dart.jpeg" alt="Dose d’art" />
          <div>
            <p>Espace culturel</p>
            <h2>Dose d’art</h2>
          </div>
        </div>

        <h1>Connexion admin</h1>
        <p class="login-subtitle">Accédez à la gestion du site</p>

        <form class="login-form" (ngSubmit)="login()">
          <label>
            <span>Nom d’utilisateur</span>
            <input type="text" name="username" [(ngModel)]="username" autocomplete="username" />
          </label>
          <label>
            <span>Mot de passe</span>
            <input type="password" name="password" [(ngModel)]="password" autocomplete="current-password" />
          </label>

          <p class="login-status" *ngIf="serverWaking && !loginError">
            Réveil du serveur en cours… La première connexion peut prendre quelques secondes.
          </p>

          <button class="primary-btn" type="submit" [disabled]="loggingIn">
            {{ loggingIn ? (serverWaking ? 'Démarrage du serveur…' : 'Connexion…') : 'Se connecter' }}
          </button>

          <p class="login-error" *ngIf="loginError">{{ loginError }}</p>
        </form>
      </div>
    </section>

    <div class="admin-shell" *ngIf="isAuthenticated">
      <aside class="admin-sidebar">
        <div class="brand-box">
          <img class="brand-mark" src="/assets/logo-dose-dart.jpeg" alt="Dose d’art" />
          <div>
            <p>Espace culturel</p>
            <h2>Dose d’art</h2>
          </div>
        </div>

        <nav class="admin-nav">
          <button type="button" [class.active]="selectedSection === 'workshops'" (click)="changeSection('workshops')">Ateliers</button>
          <button type="button" [class.active]="selectedSection === 'activities'" (click)="changeSection('activities')">Activités</button>
          <button type="button" [class.active]="selectedSection === 'events'" (click)="changeSection('events')">Événements</button>
          <button type="button" [class.active]="selectedSection === 'trainers'" (click)="changeSection('trainers')">Formateurs</button>
          <button type="button" [class.active]="selectedSection === 'news'" (click)="changeSection('news')">Nouveautés</button>
          <button type="button" [class.active]="selectedSection === 'members'" (click)="changeSection('members')">Membres</button>
          <button type="button" [class.active]="selectedSection === 'stats'" (click)="changeSection('stats')">Statistiques</button>
        </nav>

        <button class="logout-btn" type="button" (click)="logout()">Déconnexion</button>
      </aside>

      <main class="admin-main">
        <header class="admin-header">
          <div>
            <p class="eyebrow">Espace administrateur</p>
            <h1>{{ sectionLabel }}</h1>
          </div>
          <button type="button" class="icon-btn icon-btn--danger icon-btn--lg" (click)="cleanDatabase()" title="Vider toute la base de données" aria-label="Vider toute la base de données"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
        </header>

        <div *ngIf="alertText" class="alert-box">{{ alertText }}</div>

        <div *ngIf="confirmAction" class="confirm-backdrop" (click)="closeConfirmDialog()">
          <div class="confirm-modal" (click)="$event.stopPropagation()">
            <h3>{{ confirmAction.title }}</h3>
            <p>{{ confirmAction.message }}</p>
            <div class="confirm-actions">
              <button type="button" class="muted-btn" (click)="closeConfirmDialog()">Annuler</button>
              <button
                type="button"
                [class.primary-btn]="confirmAction.kind === 'primary'"
                [class.danger-btn]="confirmAction.kind === 'danger'"
                (click)="runConfirmedAction()"
              >
                {{ confirmAction.confirmText }}
              </button>
            </div>
          </div>
        </div>

        <ng-container *ngIf="selectedSection !== 'members' && selectedSection !== 'stats'">
          <section class="editor-panel">
            <div class="panel-header">
              <h3>{{ isEditing ? 'Modifier' : 'Ajouter' }} {{ sectionLabel.toLowerCase() }}</h3>
              <button type="button" class="muted-btn" *ngIf="isEditing" (click)="resetDraft()">Annuler</button>
            </div>
            <p class="upload-status" *ngIf="uploadStatus">{{ uploadStatus }}</p>

            <form class="dynamic-form" (ngSubmit)="saveCurrentSection()">
              <ng-container *ngIf="selectedSection === 'workshops'">
                <label><span>Catégorie</span><input type="text" [(ngModel)]="draft['category']" name="category" /></label>
                <label><span>Titre</span><input type="text" [(ngModel)]="draft['title']" name="title" required /></label>
                <label><span>Tranche d’âge</span><input type="text" [(ngModel)]="draft['age']" name="age" /></label>
                <label><span>Places</span><input type="text" [(ngModel)]="draft['seats']" name="seats" /></label>
                <label class="full-width"><span>Description courte</span><textarea [(ngModel)]="draft['description']" name="description" rows="3"></textarea></label>
                <label class="full-width"><span>Description détaillée</span><textarea [(ngModel)]="draft['longDescription']" name="longDescription" rows="4"></textarea></label>

                <div class="photo-field">
                  <label>
                    <span>Photo</span>
                    <input type="file" accept="image/*" [disabled]="isUploading" (change)="onImageFileSelected($event)" name="imageFile" />
                  </label>
                  <div class="image-preview" *ngIf="draft['image']">
                    <img [src]="draft['image']" alt="Aperçu de la photo" width="120" height="120" />
                  </div>
                </div>

                <div class="photo-field">
                  <label>
                    <span>Image d’arrière-plan (page détails)</span>
                    <input type="file" accept="image/*" [disabled]="isUploading" (change)="onImageFileSelected($event, 'backgroundImage')" name="backgroundImageFile" />
                  </label>
                  <p class="photo-field-hint">Cette photo s’affiche en fond transparent de la page de détails, sans masquer le texte.</p>
                  <div class="image-preview" *ngIf="draft['backgroundImage']">
                    <img [src]="draft['backgroundImage']" alt="Aperçu de l’arrière-plan" width="120" height="120" />
                    <button type="button" class="muted-btn" (click)="clearBackgroundImage()">Retirer</button>
                  </div>
                </div>
              </ng-container>

              <ng-container *ngIf="selectedSection === 'activities'">
                <label><span>Titre</span><input type="text" [(ngModel)]="draft['title']" name="title" required /></label>
                <label><span>Date</span><input type="text" [(ngModel)]="draft['date']" name="date" /></label>
                <label><span>Heure</span><input type="text" [(ngModel)]="draft['time']" name="time" /></label>
                <label>
                  <span>Formateur</span>
                  <select [(ngModel)]="draft['trainer']" name="activityTrainer">
                    <option value="">-- Sélectionner un formateur --</option>
                    <option *ngIf="draft['trainer'] && !isKnownTrainer(draft['trainer'])" [ngValue]="draft['trainer']">{{ draft['trainer'] }}</option>
                    <option *ngFor="let trainer of siteData.trainers" [ngValue]="trainerDisplayName(trainer)">{{ trainerDisplayName(trainer) }}</option>
                  </select>
                </label>
                <label><span>Nombre de participants</span><input type="number" [(ngModel)]="draft['participants']" name="participants" /></label>
                <label><span>Capacité</span><input type="number" [(ngModel)]="draft['capacity']" name="capacity" /></label>
                <label class="full-width"><span>Lieu</span><input type="text" [(ngModel)]="draft['location']" name="location" /></label>
                <label class="full-width"><span>Description</span><textarea [(ngModel)]="draft['description']" name="description" rows="3"></textarea></label>

                <div class="photo-field">
                  <span class="photo-field-title">Photos de l’activité</span>
                  <app-photo-uploader [(photos)]="draftPhotos"></app-photo-uploader>
                </div>
              </ng-container>

              <ng-container *ngIf="selectedSection === 'events'">
                <label><span>Titre</span><input type="text" [(ngModel)]="draft['title']" name="title" required /></label>
                <label><span>Type</span><input type="text" [(ngModel)]="draft['type']" name="type" /></label>
                <label><span>Date</span><input type="text" [(ngModel)]="draft['date']" name="date" /></label>
                <label><span>Heure</span><input type="text" [(ngModel)]="draft['time']" name="time" /></label>
                <label>
                  <span>Formateur</span>
                  <select [(ngModel)]="draft['trainer']" name="eventTrainer">
                    <option value="">-- Sélectionner un formateur --</option>
                    <option *ngIf="draft['trainer'] && !isKnownTrainer(draft['trainer'])" [ngValue]="draft['trainer']">{{ draft['trainer'] }}</option>
                    <option *ngFor="let trainer of siteData.trainers" [ngValue]="trainerDisplayName(trainer)">{{ trainerDisplayName(trainer) }}</option>
                  </select>
                </label>
                                <label><span>Capacité</span><input type="number" [(ngModel)]="draft['capacity']" name="capacity" /></label>
                <label class="full-width"><span>Lieu</span><input type="text" [(ngModel)]="draft['location']" name="location" /></label>
                <label class="full-width"><span>Description</span><textarea [(ngModel)]="draft['description']" name="description" rows="3"></textarea></label>

                <div class="photo-field">
                  <label class="checkbox-field"><input type="checkbox" [(ngModel)]="draft['featuredInTicker']" name="eventFeaturedInTicker" /> Afficher dans la bande d’actualités</label>

                  <span class="photo-field-title">Photos de l’événement</span>
                  <app-photo-uploader [(photos)]="draftPhotos"></app-photo-uploader>
                </div>

                <div class="photo-field">
                  <label>
                    <span>Image d’arrière-plan (page détails)</span>
                    <input type="file" accept="image/*" [disabled]="isUploading" (change)="onImageFileSelected($event, 'backgroundImage')" name="eventBackgroundImageFile" />
                  </label>
                  <p class="photo-field-hint">Cette photo s’affiche en fond transparent de la page de détails, sans masquer le texte.</p>
                  <div class="image-preview" *ngIf="draft['backgroundImage']">
                    <img [src]="draft['backgroundImage']" alt="Aperçu de l’arrière-plan" width="120" height="120" />
                    <button type="button" class="muted-btn" (click)="clearBackgroundImage()">Retirer</button>
                  </div>
                </div>
              </ng-container>

              <ng-container *ngIf="selectedSection === 'trainers'">
                <label><span>Nom</span><input type="text" [(ngModel)]="draft['name']" name="name" /></label>
                <label><span>Prénom</span><input type="text" [(ngModel)]="draft['firstname']" name="firstname" /></label>
                <label><span>Spécialité</span><input type="text" [(ngModel)]="draft['specialty']" name="specialty" /></label>
                <label><span>Atelier</span><input type="text" [(ngModel)]="draft['workshop']" name="workshop" /></label>
                <label class="full-width"><span>Bio</span><textarea [(ngModel)]="draft['bio']" name="bio" rows="4"></textarea></label>

                <div class="photo-field">
                  <label>
                    <span>Photo</span>
                    <input type="file" accept="image/*" [disabled]="isUploading" (change)="onImageFileSelected($event)" name="imageFile" />
                  </label>
                  <div class="image-preview" *ngIf="draft['image']">
                    <img [src]="draft['image']" alt="Aperçu de la photo" width="120" height="120" />
                  </div>
                </div>
              </ng-container>

              <ng-container *ngIf="selectedSection === 'news'">
                <label><span>Titre</span><input type="text" [(ngModel)]="draft['title']" name="title" required /></label>
                <label><span>Date</span><input type="text" [(ngModel)]="draft['date']" name="date" /></label>
                <label class="full-width"><span>Résumé</span><textarea [(ngModel)]="draft['summary']" name="summary" rows="3"></textarea></label>
                <label class="checkbox-field"><input type="checkbox" [(ngModel)]="draft['featuredInTicker']" name="featuredInTicker" /> Afficher dans la bande d’actualités</label>

                  <div class="photo-field">
                    <label>
                      <span>Photo (affichée si l’actualité apparaît dans les événements)</span>
                      <input type="file" accept="image/*" [disabled]="isUploading" (change)="onImageFileSelected($event)" name="newsImageFile" />
                    </label>
                    <div class="image-preview" *ngIf="draft['image'] || draft['cover']">
                      <img [src]="draft['image'] || draft['cover']" alt="Aperçu de la photo" width="120" height="120" />
                    </div>
                  </div>
                </ng-container>

              <div class="form-actions">
                <button class="primary-btn" type="submit" [disabled]="isSubmittingForm">{{ isSubmittingForm ? 'Enregistrement...' : 'Enregistrer' }}</button>
              </div>
            </form>
          </section>

          <section class="list-panel">
            <div class="panel-header">
              <h3>Liste</h3>
            </div>

            <div class="item-list" *ngIf="currentItems.length; else emptyState">
              <article class="item-card" *ngFor="let item of currentItems">
                <div class="item-thumb" *ngIf="itemCover(item)" [class.round]="selectedSection === 'trainers'">
                  <img [src]="itemCover(item)" [alt]="getItemIdentity(item, selectedSection)" loading="lazy" />
                  <span class="thumb-count" *ngIf="itemPhotoCount(item) > 1">{{ itemPhotoCount(item) }}</span>
                </div>
                <div class="item-meta">
                  <strong>{{ getItemIdentity(item, selectedSection) }}</strong>
                  <span>{{ getItemSubtitle(item, selectedSection) }}</span>
                </div>
                <div class="item-actions">
                  <button type="button" class="icon-btn icon-btn--edit" (click)="startEdit(selectedSection, item)" title="Modifier" aria-label="Modifier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg></button>
                  <button type="button" class="icon-btn icon-btn--danger" (click)="deleteCurrentItem(item.id)" title="Supprimer" aria-label="Supprimer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
                </div>
              </article>
            </div>

            <ng-template #emptyState>
              <div class="empty-state">Aucun élément pour cette catégorie.</div>
            </ng-template>
          </section>
        </ng-container>

        <ng-container *ngIf="selectedSection === 'members'">
          <section class="member-filters">
            <div class="chip-row">
              <button type="button" class="chip" [class.active]="memberScope === 'all'" (click)="setMemberScope('all')">
                Tous ({{ memberTotals.all }})
              </button>
              <button type="button" class="chip" [class.active]="memberScope === 'workshop'" (click)="setMemberScope('workshop')">
                Par atelier ({{ memberTotals.workshop }})
              </button>
              <button type="button" class="chip" [class.active]="memberScope === 'event'" (click)="setMemberScope('event')">
                Par événement ({{ memberTotals.event }})
              </button>
              <button type="button" class="chip" [class.active]="$any(memberScope) === 'activity'" (click)="setMemberScope($any('activity'))">
                Par activité ({{ $any(memberTotals).activity }})
              </button>
            </div>

            <label class="chip-search">
              <span>Recherche</span>
              <input
                type="search"
                name="memberSearch"
                placeholder="Nom ou prénom"
                [ngModel]="memberSearch"
                (ngModelChange)="setMemberSearch($event)"
              />
            </label>

            <label class="chip-select">
              <span>Destination</span>
              <select [ngModel]="memberRefFilter" (ngModelChange)="setMemberRefFilter($event)" name="memberFilter">
                <option [ngValue]="null">Toutes les destinations</option>
                <option *ngFor="let destination of memberDestinations; trackBy: trackByDestination" [ngValue]="destination.key">{{ destination.label }}</option>
              </select>
            </label>
          </section>

          <section class="editor-panel" *ngIf="isEditingMember">
            <div class="panel-header">
              <h3>Modifier {{ memberLabel(editingMember!) }}</h3>
              <button type="button" class="muted-btn" (click)="cancelMemberEdit()">Annuler</button>
            </div>

            <form class="dynamic-form" (ngSubmit)="saveMember()">
              <label><span>Prénom</span><input type="text" [(ngModel)]="memberDraft.firstName" name="memberFirstName" /></label>
              <label><span>Nom</span><input type="text" [(ngModel)]="memberDraft.lastName" name="memberLastName" /></label>
              <label><span>Email</span><input type="email" [(ngModel)]="memberDraft.email" name="memberEmail" /></label>
              <label><span>Téléphone</span><input type="text" [(ngModel)]="memberDraft.phone" name="memberPhone" /></label>
              <label><span>Âge</span><input type="number" [(ngModel)]="memberDraft.age" name="memberAge" min="0" /></label>
              <label *ngIf="memberNeedsParent"><span>Nom du parent</span><input type="text" [(ngModel)]="memberDraft.parentName" name="memberParent" /><span class="field-hint">Requis uniquement pour les moins de 15 ans.</span></label>
              <label><span>Genre</span>
                <select [(ngModel)]="memberDraft.gender" name="memberGender">
                  <option value="">-- Sélectionner un genre --</option>
                  <option value="male">Garçon</option>
                  <option value="female">Fille</option>
                </select>
              </label>
              <label class="full-width"><span>Adresse</span><input type="text" [(ngModel)]="memberDraft.address" name="memberAddress" /></label>
              <label><span>Inscrit à</span>
                <select [(ngModel)]="memberDraft.refId" name="memberDestination">
                  <option *ngFor="let destination of memberDestinationChoices; trackBy: trackByDestination" [ngValue]="destination.refId">{{ destination.label }}</option>
                </select>
              </label>
              <label *ngIf="editingMember?.target === 'event'"><span>Places</span><input type="number" [(ngModel)]="memberDraft.placeCount" name="memberPlaces" /></label>
              <label><span>Statut</span>
                <select [(ngModel)]="memberDraft.status" name="memberStatus">
                  <option value="pending">En attente</option>
                  <option value="confirmed">Confirmer</option>
                  <option value="cancelled">Rejeter</option>
                </select>
              </label>
              <label class="full-width"><span>Notes</span><textarea [(ngModel)]="memberDraft.notes" name="memberNotes" rows="3"></textarea></label>

              <div class="form-actions">
                <button class="primary-btn" type="submit" [disabled]="memberSaving">{{ memberSaving ? 'Enregistrement...' : 'Enregistrer' }}</button>
              </div>
            </form>
          </section>

          <section class="list-panel">
            <div class="panel-header">
              <h3>Membres inscrits</h3>
            </div>

            <div class="empty-state" *ngIf="memberLoading">Chargement des inscriptions…</div>

            <ng-container *ngIf="!memberLoading">
              <div class="empty-state" *ngIf="!memberGroups.length; else memberGroupsList">
                Aucune inscription pour ce filtre.
              </div>

              <ng-template #memberGroupsList>
                <div class="member-group" *ngFor="let group of memberGroups">
                  <div class="group-header">
                    <strong>{{ group.refTitle }}</strong>
                    <span>{{ memberTargetLabel(group.target) }} · {{ group.members.length }} inscrit{{ group.members.length > 1 ? 's' : '' }}</span>
                  </div>

                  <div class="item-list">
                    <article class="item-card" *ngFor="let member of group.members">
                      <div class="item-meta">
                        <strong>{{ memberLabel(member) }}</strong>
                        <span>{{ memberSubtitle(member) }}</span>
                      </div>
                      <div class="item-actions">
                        <span class="status-badge" [attr.data-status]="member.status">{{ memberStatusLabel(member.status) }}</span>
                        <button type="button" class="icon-btn icon-btn--edit" (click)="startEditMember(member)" title="Modifier" aria-label="Modifier"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg></button>
                        <button type="button" class="icon-btn icon-btn--danger" (click)="deleteMember(member)" title="Supprimer" aria-label="Supprimer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
                      </div>
                    </article>
                  </div>
                </div>
              </ng-template>
            </ng-container>
          </section>
        </ng-container>

        <ng-container *ngIf="selectedSection === 'stats'">
          <app-stats-page></app-stats-page>
        </ng-container>
      </main>
    </div>
  `,
  styleUrls: ['./admin.component.css'],
})
export class AdminComponent implements OnInit, OnDestroy {
  private readonly store = inject(SiteContentStore);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly members = inject(SiteMembersStore);

  isAuthenticated = false;
  username = '';
  password = '';
  loginError = '';
  loggingIn = false;
  serverWaking = false;
  private warmupTimer: ReturnType<typeof setTimeout> | null = null;

  isEditingMember = false;
  editingMember: Member | null = null;
  memberDraft: MemberDraft = createEmptyMemberDraft();

  isSubmittingForm = false;
  isEditing = false;
  errorMessage = '';
  uploadStatus = '';
  confirmAction: ConfirmAction | null = null;
  selectedSection: ContentSection = 'workshops';
  draft: AdminDraft = {};
  draftPhotos: string[] = [];

  get siteData(): ContentState {
    return this.store.sections();
  }

  get memberNeedsParent(): boolean {
    const age = Number(this.memberDraft.age);
    return age > 0 && age < 15;
  }

  itemCover(item: any): string {
    return uniquePhotos(item)[0] ?? '';
  }

  itemPhotoCount(item: any): number {
    return uniquePhotos(item).length;
  }

  get sectionLabel() {
    const labels: Record<ContentSection, string> = {
      workshops: 'Ateliers',
      activities: 'Activités',
      events: 'Événements',
      trainers: 'Formateurs',
      news: 'Nouveautés',
      members: 'Membres',
      stats: 'Statistiques',
    };

    return labels[this.selectedSection];
  }

  get currentItems() {
    return this.selectedSection === 'stats' ? [] : this.siteData[this.selectedSection] ?? [];
  }

  get isUploading() {
    return this.uploadStatus !== '';
  }

  get alertText() {
    return this.errorMessage || this.store.error() || this.members.error();
  }

  private readonly authSubscriptions = new Subscription();

  ngOnInit(): void {
    this.resetDraft();
    this.startWarmup();

    this.authSubscriptions.add(
      this.auth.isAuthenticated$.subscribe((isAuthenticated) => {
        if (isAuthenticated === this.isAuthenticated) {
          return;
        }

        this.applyAuthState(isAuthenticated);
        if (isAuthenticated) {
          this.loadAdminData();
        } else {
          this.cancelMemberEdit();
        }
        this.syncView();
      }),
    );

    this.authSubscriptions.add(
      this.auth.sessionExpired$.subscribe((expired) => {
        this.loginError = expired ? 'Session expirée. Reconnectez-vous.' : '';
        this.syncView();
      }),
    );

    this.auth.checkAuth().subscribe((isAuthenticated) => {
      this.applyAuthState(isAuthenticated);
      if (isAuthenticated) {
        this.loadAdminData();
      }
      this.syncView();
    });
  }

  ngOnDestroy(): void {
    this.authSubscriptions.unsubscribe();
    if (this.warmupTimer) {
      clearTimeout(this.warmupTimer);
      this.warmupTimer = null;
    }
  }

  private startWarmup(): void {
    if (this.warmupTimer) {
      clearTimeout(this.warmupTimer);
    }
    this.warmupTimer = setTimeout(() => {
      this.serverWaking = true;
      this.syncView();
    }, 1200);

    void this.auth.warmUp().then(() => {
      if (this.warmupTimer) {
        clearTimeout(this.warmupTimer);
        this.warmupTimer = null;
      }
      this.serverWaking = false;
      this.syncView();
    });
  }

  private loadAdminData(): void {
    void this.store.load('admin');
    void this.members.load();
  }

  login(): void {
    if (this.loggingIn) {
      return;
    }

    this.loggingIn = true;
    this.loginError = '';

    this.auth.login(this.username, this.password).subscribe({
      next: () => {
        this.serverWaking = false;
        this.applyAuthState(true);
        this.loginError = '';
        this.loadAdminData();
        this.syncView();
      },
      error: (error) => {
        this.applyAuthState(false);
        this.loginError = error?.error?.message ?? error?.message ?? 'Identifiants invalides.';
        this.syncView();
      },
    });
  }

  private applyAuthState(isAuthenticated: boolean): void {
    this.isAuthenticated = isAuthenticated;
    this.loggingIn = false;
  }

  private syncView(): void {
    this.cdr.markForCheck();
  }

  changeSection(section: ContentSection) {
    this.selectedSection = section;
    this.resetDraft();

    if (section === 'members' || section === 'stats') {
      void this.members.load().then(() => this.syncView());
    }
  }

  trainerDisplayName(trainer: { firstname?: string; name?: string }) {
    return `${trainer.firstname ?? ''} ${trainer.name ?? ''}`.trim();
  }

  isKnownTrainer(value: string) {
    return this.siteData.trainers.some((trainer) => this.trainerDisplayName(trainer) === value);
  }

  memberTargetLabel(target: MemberTarget) {
    if (target === 'workshop') return 'Atelier';
    if (target === 'event') return 'Événement';
    return 'Activité';
  }

  memberGenderLabel(gender?: string) {
    const value = String(gender ?? '').trim().toLowerCase();
    if (value === 'female' || value === 'fille') return 'Fille';
    if (value === 'male' || value === 'garçon' || value === 'garcon') return 'Garçon';
    return '';
  }

  get memberGroups() {
    return this.members.groups();
  }

  get memberTotals() {
    return this.members.totals();
  }

  get memberScope() {
    return this.members.scope();
  }

  get memberRefFilter() {
    return this.members.refFilter();
  }

  get memberSearch() {
    return this.members.search();
  }

  setMemberSearch(term: string) {
    this.members.setSearch(term);
  }

  get memberLoading() {
    return this.members.loading();
  }

  get memberSaving() {
    return this.members.saving() || this.isSubmittingForm;
  }

  private readonly editingTargetState = signal<MemberTarget | null>(null);

  get memberDestinations() {
    return this.members.destinations();
  }

  get memberDestinationChoices() {
    return this.destinationChoices();
  }

  private readonly destinationChoices = computed(() => {
    const target = this.editingTargetState();
    return target ? this.members.destinations().filter((item) => item.target === target) : [];
  });

  trackByDestination(_index: number, item: { key: string }): string {
    return item.key;
  }

  setMemberScope(scope: MemberScope) {
    this.members.setScope(scope);
  }

  setMemberRefFilter(key: string | null) {
    this.members.setRefFilter(key);
  }

  startEditMember(member: Member) {
    this.editingMember = member;
    this.isEditingMember = true;
    this.editingTargetState.set(member.target);
    this.memberDraft = {
      firstName: member.firstName ?? '',
      lastName: member.lastName ?? '',
      gender: member.gender ?? '',
      email: member.email ?? '',
      phone: member.phone ?? '',
      parentName: member.parentName ?? '',
      address: member.address ?? '',
      age: Number(member.age ?? 0),
      placeCount: Number(member.placeCount ?? 1),
      notes: member.notes ?? '',
      status: member.status ?? 'pending',
      refId: Number(member.refId),
    };
  }

  cancelMemberEdit() {
    this.editingMember = null;
    this.isEditingMember = false;
    this.editingTargetState.set(null);
    this.memberDraft = createEmptyMemberDraft();
  }

  async saveMember() {
    const member = this.editingMember;

    if (!member) {
      return;
    }

    this.isSubmittingForm = true;
    this.errorMessage = '';

    const draft = this.memberDraft;
    const age = Number(draft.age) || 0;
    const patch: Record<string, any> = {
      firstName: draft.firstName,
      lastName: draft.lastName,
      email: draft.email,
      phone: draft.phone,
      parentName: age > 0 && age < 15 ? draft.parentName : '',
      address: draft.address,
      age,
      gender: draft.gender,
      notes: draft.notes,
      status: draft.status,
      refId: Number(draft.refId),
    };

    if (member.target === 'event') {
      patch['placeCount'] = Number(draft.placeCount) || 1;
    }

    try {
      await this.members.update(member, patch);
      this.cancelMemberEdit();
    } catch {
      // L'erreur est déjà exposée par le store.
    } finally {
      this.isSubmittingForm = false;
      this.syncView();
    }
  }

  deleteMember(member: Member) {
    this.confirmAction = {
      title: 'Supprimer ce membre',
      message: `L'inscription de ${this.memberLabel(member)} sera définitivement supprimée de la base de données.`,
      confirmText: 'Oui, supprimer',
      kind: 'danger',
      action: async () => {
        this.isSubmittingForm = true;
        this.errorMessage = '';

        try {
          await this.members.remove(member);

          if (this.editingMember?.target === member.target && this.editingMember?.id === member.id) {
            this.cancelMemberEdit();
          }
        } catch {
          // L'erreur est déjà exposée par le store.
        } finally {
          this.isSubmittingForm = false;
          this.syncView();
        }
      },
    };
  }

  memberLabel(member: Member) {
    return `${member.firstName} ${member.lastName}`.trim() || 'Membre sans nom';
  }

  memberSubtitle(member: Member) {
    const genderLabel = this.memberGenderLabel(member.gender);
    const details = [
      member.email,
      member.phone,
      member.parentName ? `Parent : ${member.parentName}` : '',
      member.age ? `${member.age} ans` : '',
      genderLabel,
      member.address,
    ];

    return details.filter(Boolean).join(' · ') || 'Aucune coordonnée';
  }

  memberStatusLabel(status: string) {
    const labels: Record<string, string> = {
      pending: 'En attente',
      confirmed: 'Confirmée',
      cancelled: 'Annulée',
      attended: 'Présent',
    };

    return labels[status] ?? status;
  }

  cleanDatabase() {
    this.confirmAction = {
      title: 'Nettoyer toute la base de données',
      message: 'Attention : cette action va supprimer toutes les données (ateliers, activités, événements, formateurs, actualités, inscriptions et toutes les statistiques) pour repartir avec un site complètement propre. Cette action est irréversible.',
      confirmText: 'Oui, tout nettoyer',
      kind: 'danger',
      action: async () => {
        try {
          await this.store.resetAll();
        } catch {
          const sections: Array<'workshops' | 'activities' | 'events' | 'trainers' | 'news'> = ['workshops', 'activities', 'events', 'trainers', 'news'];
          const data = this.siteData;
          for (const sec of sections) {
            const list = [...(data[sec] || [])];
            for (const item of list) {
              if (item?.id) {
                try {
                  await this.store.remove(sec, item.id);
                } catch {}
              }
            }
          }
          for (const member of [...this.members.members()]) {
            try {
              await this.members.remove(member);
            } catch {}
          }
          await this.store.reload();
        }
        this.members.clear();
        this.cancelMemberEdit();
        this.resetDraft();
        this.syncView();
      },
    };
  }
  logout() {
    this.auth.clearSession();
    this.members.clear();
    this.errorMessage = '';
    this.applyAuthState(false);
    this.cancelMemberEdit();
    this.resetDraft();
  }

  resetDraft() {
    this.isEditing = false;
    this.draft = this.createEmptyDraft(this.selectedSection);
    this.draftPhotos = [];
  }

  clearBackgroundImage() {
    this.draft['backgroundImage'] = '';
  }

  onImageFileSelected(event: Event, field?: 'image' | 'cover' | 'backgroundImage') {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.errorMessage = '';

    const rejection = this.rejectImage(file);
    if (rejection) {
      this.errorMessage = rejection;
      input.value = '';
      return;
    }

    this.uploadStatus = `Envoi de ${file.name}…`;
    this.syncView();

    this.store
      .uploadImage(file)
      .then((url) => {
        if (field) {
          this.draft[field] = url;
        } else if (this.selectedSection === 'activities' || this.selectedSection === 'events') {
          this.draft['cover'] = url;
          this.draftPhotos = [url, ...this.draftPhotos.filter((p) => p !== url)];
          this.draft['gallery'] = [...this.draftPhotos];
        } else {
          this.draft['image'] = url;
        }
      })
      .catch((error) => {
        this.errorMessage = this.describeUploadError(error);
      })
      .finally(() => {
        this.uploadStatus = '';
        input.value = '';
        this.syncView();
      });
  }

  private rejectImage(file: File): string {
    if (!UPLOADABLE_IMAGE_TYPES.includes(file.type)) {
      return `« ${file.name} » n’est pas une image prise en charge. Utilisez un JPEG, PNG, GIF ou WEBP.`;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return `« ${file.name} » dépasse ${MAX_UPLOAD_BYTES / (1024 * 1024)} Mo.`;
    }
    return '';
  }

  private describeUploadError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 413) {
        return 'Image trop lourde : choisissez un fichier plus petit.';
      }
      const message = error.error?.message ?? error.error?.error?.message;
      return message ?? `Envoi impossible (${error.status}).`;
    }
    return 'Envoi impossible.';
  }

  closeConfirmDialog() {
    this.confirmAction = null;
  }

  async runConfirmedAction() {
    if (!this.confirmAction) {
      return;
    }

    const action = this.confirmAction.action;
    this.closeConfirmDialog();
    await action();
  }

  async saveCurrentSection() {
    if (this.isEditing) {
      this.confirmAction = {
        title: 'Confirmer la modification',
        message: 'Voulez-vous enregistrer les changements sur cet élément ?',
        confirmText: 'Oui, enregistrer',
        kind: 'primary',
        action: async () => {
          await this.executeSaveCurrentSection();
        },
      };
      return;
    }

    await this.executeSaveCurrentSection();
  }

  private async executeSaveCurrentSection() {
    if (this.selectedSection === 'stats') {
      this.errorMessage = 'Cette section ne contient aucun élément à enregistrer.';
      return;
    }

    this.isSubmittingForm = true;
    this.errorMessage = '';

    try {
      const payload = this.preparePayload(this.selectedSection, this.draft);

      if (this.isEditing) {
        await this.store.update(this.selectedSection, Number(this.draft['id']), payload);
      } else {
        await this.store.create(this.selectedSection, payload);
      }

      this.resetDraft();
      this.syncView();
    } catch (error) {
      this.errorMessage = this.store.error() || 'Une erreur est survenue lors de l’enregistrement.';
    } finally {
      this.isSubmittingForm = false;
      this.syncView();
    }
  }

  async deleteCurrentItem(id: number | undefined) {
    if (id === undefined || id === null || !Number.isFinite(Number(id))) {
      this.errorMessage = 'Identifiant introuvable pour cette suppression.';
      return;
    }

    const section = this.selectedSection;
    if (section === 'stats') {
      this.errorMessage = 'Cette section ne contient aucun élément à supprimer.';
      return;
    }

    this.confirmAction = {
      title: 'Supprimer cet élément',
      message: 'Cette action supprimera définitivement l’élément sélectionné de la base de données.',
      confirmText: 'Oui, supprimer',
      kind: 'danger',
      action: async () => {
        this.isSubmittingForm = true;
        this.errorMessage = '';
        try {
          await this.store.remove(section, Number(id));
          this.resetDraft();
        } catch {
          // L'erreur est déjà exposée par le store.
        } finally {
          this.isSubmittingForm = false;
          this.syncView();
        }
      },
    };
  }

  startEdit(section: ContentSection, item: any) {
    this.selectedSection = section;
    this.isEditing = true;
    this.draft = { ...item };
    if (section === 'activities' || section === 'events') {
      this.draftPhotos = uniquePhotos(item);
      this.draft['gallery'] = [...this.draftPhotos];
    } else {
      this.draftPhotos = [];
    }
  }

  private createEmptyDraft(section: ContentSection): AdminDraft {
    switch (section) {
      case 'workshops':
        return {
          category: '',
          title: '',
          age: '',
          seats: '',
          color: 'sunset',
          description: '',
          image: '',
          backgroundImage: '',
          longDescription: '',
        };
      case 'activities':
        return {
          title: '',
          subtitle: '',
          description: '',
          date: '',
          time: '',
          trainer: '',
          participants: 0,
          capacity: 0,
          gallery: [],
          location: '',
        };
      case 'events':
        return {
          title: '',
          date: '',
          time: '',
          type: '',
          description: '',
          trainer: '',
          participants: 0,
          capacity: 0,
          gallery: [],
          location: '',
          backgroundImage: '',
        };
      case 'trainers':
        return {
          name: '',
          firstname: '',
          specialty: '',
          workshop: '',
          image: '',
          bio: '',
        };
      case 'news':
        return {
          title: '',
          summary: '',
          date: '',
          badge: '',
          image: '',
          featuredInTicker: false,
        };
      case 'members':
        return {
          firstName: '',
          lastName: '',
          email: '',
          phone: '',
          notes: '',
        };
      case 'stats':
        return {};
      default:
        return {};
    }
  }

  private preparePayload(section: ContentSection, draft: AdminDraft) {
    if (section === 'workshops') {
      return {
        category: draft['category'] ?? '',
        title: draft['title'] ?? '',
        age: draft['age'] ?? '',
        seats: draft['seats'] ?? '',
        color: draft['color'] ?? 'sunset',
        description: draft['description'] ?? '',
        image: draft['image'] ?? '',
        backgroundImage: draft['backgroundImage'] ?? '',
        longDescription: draft['longDescription'] ?? '',
      };
    }

    if (section === 'activities') {
      return {
        title: draft['title'] ?? '',
        subtitle: draft['subtitle'] ?? '',
        description: draft['description'] ?? '',
        date: draft['date'] ?? '',
        time: draft['time'] ?? '',
        trainer: draft['trainer'] ?? '',
        participants: Number(draft['participants'] ?? 0),
        capacity: Number(draft['capacity'] ?? 0),
        cover: this.draftPhotos[0] ?? draft['cover'] ?? '',
        gallery: this.draftPhotos.length ? [...this.draftPhotos] : (draft['gallery'] ?? []),
        location: draft['location'] ?? '',
      };
    }

    if (section === 'events') {
      return {
        title: draft['title'] ?? '',
        date: draft['date'] ?? '',
        time: draft['time'] ?? '',
        type: draft['type'] ?? '',
        description: draft['description'] ?? '',
        trainer: draft['trainer'] ?? '',
        participants: Number(draft['participants'] ?? 0),
        capacity: Number(draft['capacity'] ?? 0),
        cover: this.draftPhotos[0] ?? draft['cover'] ?? '',
        gallery: this.draftPhotos.length ? [...this.draftPhotos] : (draft['gallery'] ?? []),
        location: draft['location'] ?? '',
        backgroundImage: draft['backgroundImage'] ?? '',
      };
    }

    if (section === 'trainers') {
      return {
        name: draft['name'] ?? '',
        firstname: draft['firstname'] ?? '',
        specialty: draft['specialty'] ?? '',
        workshop: draft['workshop'] ?? '',
        image: draft['image'] ?? '',
        bio: draft['bio'] ?? '',
      };
    }

    if (section === 'news') {
      return {
        title: draft['title'] ?? '',
        date: draft['date'] ?? '',
        summary: draft['summary'] ?? '',
        badge: draft['badge'] ?? '',
        image: draft['image'] ?? draft['cover'] ?? '',
        cover: draft['cover'] ?? draft['image'] ?? '',
        featuredInTicker: Boolean(draft['featuredInTicker']),
      };
    }

    return {
      firstName: draft['firstName'] ?? '',
      lastName: draft['lastName'] ?? '',
      email: draft['email'] ?? '',
      phone: draft['phone'] ?? '',
      notes: draft['notes'] ?? '',
    };
  }

  getItemIdentity(item: any, section: ContentSection) {
    if (section === 'workshops') return item.title ?? 'Atelier';
    if (section === 'activities') return item.title ?? 'Activité';
    if (section === 'events') return item.title ?? 'Événement';
    if (section === 'trainers') return `${item.firstname ?? ''} ${item.name ?? ''}`.trim() || 'Formateur';
    if (section === 'news') return item.title ?? 'Nouvelle';
    return `${item.firstName ?? ''} ${item.lastName ?? ''}`.trim() || 'Membre';
  }

  getItemSubtitle(item: any, section: ContentSection) {
    if (section === 'workshops') return item.category ?? item.age ?? 'Atelier';
    if (section === 'activities') return `${item.date ?? ''} • ${item.location ?? ''}`.trim();
    if (section === 'events') return `${item.date ?? ''} • ${item.location ?? ''}`.trim();
    if (section === 'trainers') return item.specialty ?? 'Animation';
    if (section === 'news') return item.badge ?? item.date ?? 'Actualité';
    return item.email ?? item.phone ?? 'Membre';
  }
}

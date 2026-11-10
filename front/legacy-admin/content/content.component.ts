import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContentService } from '../../../services/content.service';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';
import { Subscription, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { WorkshopListComponent } from '../../admin/workshop/workshop-list.component';

@Component({
  selector: 'app-content',
  standalone: true,
  imports: [CommonModule, WorkshopListComponent],
  templateUrl: './content.component.html',
  styleUrls: ['./content.component.scss']
})
export class ContentComponent implements OnInit, OnDestroy {
  content: any[] = [];
  loading = true;
  error = '';
  activeTab = 'workshops';
  user: any;
  private contentSubscription: Subscription | undefined;
  private authSubscription: Subscription | undefined;

  constructor(
    private contentService: ContentService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // Vérifier si l'utilisateur est authentifié
    this.authSubscription = this.authService.checkAuth().pipe(
      tap(isAuthenticated => {
        if (isAuthenticated) {
          this.user = this.authService.currentUserValue;
          // Charger les données immédiatement
          this.loadContent();
        }
      })
    ).subscribe(isAuthenticated => {
      if (!isAuthenticated) {
        this.router.navigate(['/login']);
      }
    });
  }

  loadContent() {
    this.loading = true;
    this.error = '';

    // S'abonner aux mises à jour du contenu
    this.contentSubscription = this.contentService.content$.subscribe(data => {
      this.content = data;
      this.loading = false;
      console.log('Contenu mis à jour:', data);
    }, error => {
      this.error = error.message || 'Erreur lors du chargement du contenu';
      this.loading = false;
      console.error('Erreur de chargement du contenu:', error);
    });

    // Déclencher le chargement des données
    this.contentService.loadContent().subscribe(
      () => {
        console.log('Données chargées avec succès');
      },
      error => {
        this.error = error.message || 'Erreur lors du chargement des données';
        this.loading = false;
        console.error('Erreur détaillée:', error);
      }
    );
  }

  // Méthode pour recharger le contenu
  reloadContent() {
    this.loading = true;
    this.error = '';

    this.contentService.reloadContent().subscribe(
      () => {
        console.log('Données rechargées avec succès');
      },
      error => {
        this.error = error.message || 'Erreur lors du rechargement des données';
        this.loading = false;
        console.error('Erreur détaillée:', error);
      }
    );
  }

  ngOnDestroy() {
    // Désabonner l'abonnement pour éviter les fuites de mémoire
    if (this.contentSubscription) {
      this.contentSubscription.unsubscribe();
    }
  }

  // Méthodes pour gérer les opérations CRUD
  addWorkshop(workshop: any) {
    this.contentService.addWorkshop(workshop).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de l'ajout du atelier";
        this.loading = false;
      }
    );
  }

  updateWorkshop(id: number, workshop: any) {
    this.contentService.updateWorkshop(id, workshop).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de la mise à jour du atelier";
        this.loading = false;
      }
    );
  }

  deleteWorkshop(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce atelier ?')) {
      this.contentService.deleteWorkshop(id).subscribe(
        () => {
          // Rafraîchir le contenu après une opération réussie
          this.reloadContent();
        },
        error => {
          this.error = "Erreur lors de la suppression du atelier";
          this.loading = false;
        }
      );
    }
  }

  // Méthodes similaires pour les autres types de contenu
  addActivity(activity: any) {
    this.contentService.addActivity(activity).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de l'ajout de l'activité";
        this.loading = false;
      }
    );
  }

  updateActivity(id: number, activity: any) {
    this.contentService.updateActivity(id, activity).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de la mise à jour de l'activité";
        this.loading = false;
      }
    );
  }

  deleteActivity(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette activité ?')) {
      this.contentService.deleteActivity(id).subscribe(
        () => {
          // Rafraîchir le contenu après une opération réussie
          this.reloadContent();
        },
        error => {
          this.error = "Erreur lors de la suppression de l'activité";
          this.loading = false;
        }
      );
    }
  }

  addEvent(event: any) {
    this.contentService.addEvent(event).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de l'ajout de l'événement";
        this.loading = false;
      }
    );
  }

  updateEvent(id: number, event: any) {
    this.contentService.updateEvent(id, event).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de la mise à jour de l'événement";
        this.loading = false;
      }
    );
  }

  deleteEvent(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet événement ?')) {
      this.contentService.deleteEvent(id).subscribe(
        () => {
          // Rafraîchir le contenu après une opération réussie
          this.reloadContent();
        },
        error => {
          this.error = "Erreur lors de la suppression de l'événement";
          this.loading = false;
        }
      );
    }
  }

  addTrainer(trainer: any) {
    this.contentService.addTrainer(trainer).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de l'ajout du formateur";
        this.loading = false;
      }
    );
  }

  updateTrainer(id: number, trainer: any) {
    this.contentService.updateTrainer(id, trainer).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de la mise à jour du formateur";
        this.loading = false;
      }
    );
  }

  deleteTrainer(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce formateur ?')) {
      this.contentService.deleteTrainer(id).subscribe(
        () => {
          // Rafraîchir le contenu après une opération réussie
          this.reloadContent();
        },
        error => {
          this.error = "Erreur lors de la suppression du formateur";
          this.loading = false;
        }
      );
    }
  }

  addNews(news: any) {
    this.contentService.addNews(news).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de l'ajout de la news";
        this.loading = false;
      }
    );
  }

  updateNews(id: number, news: any) {
    this.contentService.updateNews(id, news).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de la mise à jour de la news";
        this.loading = false;
      }
    );
  }

  deleteNews(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette news ?')) {
      this.contentService.deleteNews(id).subscribe(
        () => {
          // Rafraîchir le contenu après une opération réussie
          this.reloadContent();
        },
        error => {
          this.error = "Erreur lors de la suppression de la news";
          this.loading = false;
        }
      );
    }
  }

  addMember(member: any) {
    this.contentService.addMember(member).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de l'ajout du membre";
        this.loading = false;
      }
    );
  }

  updateMember(id: number, member: any) {
    this.contentService.updateMember(id, member).subscribe(
      () => {
        // Rafraîchir le contenu après une opération réussie
        this.reloadContent();
      },
      error => {
        this.error = "Erreur lors de la mise à jour du membre";
        this.loading = false;
      }
    );
  }

  logout() {
    this.authService.logout().subscribe(
      () => {
        // Rediriger vers la page de connexion après la déconnexion
        this.router.navigate(['/login']);
      },
      error => {
        console.error('Erreur lors de la déconnexion:', error);
        // Même en cas d'erreur, rediriger vers la page de connexion
        this.router.navigate(['/login']);
      }
    );
  }

  deleteMember(id: number) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce membre ?')) {
      this.contentService.deleteMember(id).subscribe(
        () => {
          // Rafraîchir le contenu après une opération réussie
          this.reloadContent();
        },
        error => {
          this.error = "Erreur lors de la suppression du membre";
          this.loading = false;
        }
      );
    }
  }
}
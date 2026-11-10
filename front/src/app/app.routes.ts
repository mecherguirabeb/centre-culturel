import { Routes } from '@angular/router';
import { AdminComponent } from './features/admin/admin.component';
import { ActiviteDetailComponent } from './features/activites/activite-detail.component';
import { ActivitesComponent } from './features/activites/activites.component';
import { AtelierDetailComponent } from './features/ateliers/atelier-detail.component';
import { AteliersComponent } from './features/ateliers/ateliers.component';
import { CatalogueComponent } from './features/catalogue/catalogue.component';
import { EvenementDetailComponent } from './features/evenements/evenement-detail.component';
import { EvenementsComponent } from './features/evenements/evenements.component';
import { FormateursComponent } from './features/formateurs/formateurs.component';
import { LandingComponent } from './features/landing/landing.component';
import { StatsComponent } from './features/admin/stats/stats.component';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', redirectTo: 'admin', pathMatch: 'full' },
  { path: 'catalogue', component: CatalogueComponent },
  { path: 'ateliers', component: AteliersComponent },
  { path: 'ateliers/:id', component: AtelierDetailComponent },
  { path: 'activites', component: ActivitesComponent },
  { path: 'activites/:id', component: ActiviteDetailComponent },
  { path: 'formateurs', component: FormateursComponent },
  { path: 'evenements', component: EvenementsComponent },
  { path: 'evenements/:id', component: EvenementDetailComponent },
  { path: 'admin', component: AdminComponent },
  { path: 'admin/stats', component: StatsComponent },
  { path: 'admin/content', redirectTo: 'admin', pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];

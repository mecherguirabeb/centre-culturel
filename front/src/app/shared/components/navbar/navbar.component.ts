import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteContentStore } from '../../../services/site-content.store';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  standalone: true,
  imports: [CommonModule]
})
export class NavbarComponent {
  private readonly contentStore = inject(SiteContentStore);
  
  // Exposer les données du store au template
  readonly activityCards = () => (this.contentStore.sections() as any).activities;
  readonly tickerNews = this.contentStore.tickerNews as any;
  
  constructor() { }
}

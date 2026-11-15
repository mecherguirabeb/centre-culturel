import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SiteContentStore } from '../../services/site-content.store';

type SectionKey = 'all' | 'ateliers' | 'activites' | 'formateurs' | 'evenements';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './catalogue.component.html',
  styleUrls: ['./catalogue.component.css'],
})
export class CatalogueComponent implements OnInit {
  private readonly store = inject(SiteContentStore);

  onImgError(event: Event) {
    const img = event.target as HTMLImageElement;
    if (img && !img.dataset['fallback']) {
      img.dataset['fallback'] = 'true';
      img.src = 'assets/logo-dose-dart.jpeg';
    }
  }
  search = '';
  selectedSection: SectionKey = 'all';

  get activities() {
    return this.store.sections().activities;
  }

  get workshops() {
    return this.store.sections().workshops;
  }

  get trainers() {
    return this.store.sections().trainers;
  }

  get events() {
    return this.store.sections().events;
  }

  constructor(private route: ActivatedRoute) {}

  ngOnInit() {
    this.store.load('public');
    this.route.queryParamMap.subscribe((params) => {
      const section = params.get('section');
      const validSections: SectionKey[] = ['all', 'ateliers', 'activites', 'formateurs', 'evenements'];
      this.selectedSection = validSections.includes(section as SectionKey) ? (section as SectionKey) : 'all';
    });
  }

  get filteredWorkshops() {
    return this.filterByQuery(this.workshops, ['title', 'category', 'description']);
  }

  get filteredActivities() {
    return this.filterByQuery(this.activities, ['title', 'subtitle', 'description']);
  }

  get filteredTrainers() {
    return this.filterByQuery(this.trainers, ['name', 'firstname', 'specialty', 'workshop', 'bio']);
  }

  get filteredEvents() {
    return this.filterByQuery(this.events, ['title', 'type']);
  }

  get totalResults() {
    if (this.selectedSection !== 'all') {
      return this.getSectionResults(this.selectedSection);
    }

    return this.filteredWorkshops.length + this.filteredActivities.length + this.filteredTrainers.length + this.filteredEvents.length;
  }

  get sectionTitle() {
    switch (this.selectedSection) {
      case 'ateliers':
        return 'Tous les ateliers';
      case 'activites':
        return 'Toutes les activités';
      case 'formateurs':
        return 'Tous les formateurs';
      case 'evenements':
        return 'Tous les événements';
      default:
        return 'Tous les ateliers et activités';
    }
  }

  showSection(section: Exclude<SectionKey, 'all'>) {
    return this.selectedSection === 'all' || this.selectedSection === section;
  }

  private getSectionResults(section: Exclude<SectionKey, 'all'>) {
    switch (section) {
      case 'ateliers':
        return this.filteredWorkshops.length;
      case 'activites':
        return this.filteredActivities.length;
      case 'formateurs':
        return this.filteredTrainers.length;
      case 'evenements':
        return this.filteredEvents.length;
      default:
        return 0;
    }
  }

  private filterByQuery<T extends Record<string, any>>(items: T[], fields: string[]) {
    const query = this.search.trim().toLowerCase();

    if (!query) {
      return items;
    }

    return items.filter((item) =>
      fields.some((field) => {
        const value = item[field];
        return typeof value === 'string' && value.toLowerCase().includes(query);
      })
    );
  }
}

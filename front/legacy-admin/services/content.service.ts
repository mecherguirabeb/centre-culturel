import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class ContentService {
  private contentSubject = new BehaviorSubject<any[]>([]);
  content$ = this.contentSubject.asObservable();

  constructor(private http: HttpClient) { }

  loadContent() {
    return this.http.get<any>('http://localhost:3000/admin/content').pipe(
      tap(data => {
        console.log('Données chargées:', data);
        this.contentSubject.next(data);
      }),
      catchError(error => {
        console.error('Erreur lors du chargement du contenu:', error);
        this.contentSubject.next([]);
        return of([]);
      })
    );
  }

  // Méthode pour recharger le contenu
  reloadContent() {
    this.contentSubject.next([]);
    return this.loadContent();
  }

  addContent(newContent: any) {
    return this.http.post<any>('http://localhost:3000/admin/content', newContent).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateContent(id: number, updatedContent: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/${id}`, updatedContent).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteContent(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }

  // Méthodes spécifiques pour chaque type de contenu
  addWorkshop(workshop: any) {
    return this.http.post<any>('http://localhost:3000/admin/content/workshops', workshop).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateWorkshop(id: number, workshop: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/workshops/${id}`, workshop).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteWorkshop(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/workshops/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }

  addActivity(activity: any) {
    return this.http.post<any>('http://localhost:3000/admin/content/activities', activity).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateActivity(id: number, activity: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/activities/${id}`, activity).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteActivity(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/activities/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }

  addEvent(event: any) {
    return this.http.post<any>('http://localhost:3000/admin/content/events', event).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateEvent(id: number, event: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/events/${id}`, event).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteEvent(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/events/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }

  addTrainer(trainer: any) {
    return this.http.post<any>('http://localhost:3000/admin/content/trainers', trainer).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateTrainer(id: number, trainer: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/trainers/${id}`, trainer).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteTrainer(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/trainers/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }

  addNews(news: any) {
    return this.http.post<any>('http://localhost:3000/admin/content/news', news).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateNews(id: number, news: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/news/${id}`, news).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteNews(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/news/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }

  addMember(member: any) {
    return this.http.post<any>('http://localhost:3000/admin/content/members', member).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next([...currentContent, response]);
      })
    );
  }

  updateMember(id: number, member: any) {
    return this.http.patch<any>(`http://localhost:3000/admin/content/members/${id}`, member).pipe(
      tap(response => {
        const currentContent = this.contentSubject.value;
        const index = currentContent.findIndex(item => item.id === id);
        if (index !== -1) {
          currentContent[index] = response;
          this.contentSubject.next([...currentContent]);
        }
      })
    );
  }

  deleteMember(id: number) {
    return this.http.delete<any>(`http://localhost:3000/admin/content/members/${id}`).pipe(
      tap(() => {
        const currentContent = this.contentSubject.value;
        this.contentSubject.next(currentContent.filter(item => item.id !== id));
      })
    );
  }
}

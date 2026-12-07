import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true,
  imports: [CommonModule, RouterModule],
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private keepAliveTimer: ReturnType<typeof setInterval> | null = null;

  title = 'Espace Culturel - Administration';

  ngOnInit(): void {
    void this.auth.warmUp();

    if (typeof window !== 'undefined') {
      this.keepAliveTimer = setInterval(() => {
        if (document.visibilityState === 'visible') {
          void this.auth.warmUp(true);
        }
      }, 9 * 60 * 1000);
    }
  }

  ngOnDestroy(): void {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }
}

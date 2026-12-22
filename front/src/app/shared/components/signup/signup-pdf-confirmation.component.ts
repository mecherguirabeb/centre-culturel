import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { DomSanitizer, type SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-signup-pdf-confirmation',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="success-panel">
      <span class="success-mark" aria-hidden="true">✓</span>
      <h4>{{ heading }}</h4>
      <ng-content></ng-content>

      <div class="pdf-preview-shell" *ngIf="currentPdfUrl()">
        <div class="pdf-status" *ngIf="loadingPdf()">
          <span class="pdf-spinner" aria-hidden="true"></span>
          <span>Chargement de votre fiche PDF…</span>
        </div>

        <div
          #pagesContainer
          class="pdf-canvas-pages"
          [hidden]="!renderedWithCanvas()"
          role="region"
          [attr.aria-label]="previewTitle"
        ></div>

        <iframe
          *ngIf="fallbackIframeUrl() && !renderedWithCanvas()"
          class="pdf-preview"
          [src]="fallbackIframeUrl()"
          [title]="previewTitle"
        ></iframe>

        <div class="pdf-error-box" *ngIf="pdfError() && !loadingPdf()">
          <p>{{ pdfError() }}</p>
          <button class="ghost-btn" type="button" (click)="reloadPdf()">Réessayer l’affichage</button>
        </div>
      </div>

      <p *ngIf="!currentPdfUrl()">Le PDF de confirmation n’est pas disponible pour le moment.</p>

      <div class="success-actions">
        <button
          class="pdf-link"
          type="button"
          *ngIf="currentPdfUrl()"
          (click)="downloadPdf()"
          [disabled]="downloadingPdf()"
        >
          {{ downloadingPdf() ? 'Téléchargement…' : 'Télécharger le PDF' }}
        </button>
        <button
          class="ghost-btn"
          type="button"
          *ngIf="currentPdfUrl()"
          (click)="openPdf()"
        >
          Ouvrir le PDF
        </button>
        <button class="ghost-btn" type="button" (click)="closed.emit()">Retour au site</button>
      </div>
    </div>
  `,
})
export class SignupPdfConfirmationComponent implements AfterViewInit, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);

  @Input() heading = 'Confirmation enregistrée';
  @Input() downloadFileName = 'confirmation.pdf';
  @Input() previewTitle = 'Confirmation en PDF';
  @Input() set pdfUrl(value: string | null) {
    const normalized = value ? value.trim() : null;
    if (normalized === this.currentPdfUrl()) return;
    this.currentPdfUrl.set(normalized);
    if (this.viewReady) {
      void this.loadPdf(normalized);
    }
  }
  @Output() closed = new EventEmitter<void>();

  @ViewChild('pagesContainer') private pagesContainer?: ElementRef<HTMLDivElement>;

  readonly currentPdfUrl = signal<string | null>(null);
  readonly loadingPdf = signal(false);
  readonly pdfError = signal('');
  readonly downloadingPdf = signal(false);
  readonly renderedWithCanvas = signal(false);
  readonly fallbackIframeUrl = signal<SafeResourceUrl | null>(null);

  private viewReady = false;
  private destroyed = false;
  private activeController: AbortController | null = null;
  private pdfBlob: Blob | null = null;
  private blobUrl: string | null = null;
  private activePdfDoc: { destroy?: () => Promise<void> | void } | null = null;
  private loadSequence = 0;

  ngAfterViewInit(): void {
    this.viewReady = true;
    const url = this.currentPdfUrl();
    if (url) {
      void this.loadPdf(url);
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.cancelPendingLoad();
    this.revokeBlobUrl();
  }

  reloadPdf(): void {
    const url = this.currentPdfUrl();
    if (url) {
      void this.loadPdf(url);
    }
  }

  openPdf(): void {
    if (typeof window === 'undefined') return;
    const target = this.blobUrl ?? this.currentPdfUrl();
    if (target) {
      window.open(target, '_blank', 'noopener');
    }
  }

  async downloadPdf(): Promise<void> {
    const url = this.currentPdfUrl();
    if (!url || typeof window === 'undefined' || this.downloadingPdf()) return;

    this.downloadingPdf.set(true);
    try {
      const blob = this.pdfBlob ?? (await this.fetchPdfBlob(url));
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = this.downloadFileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);
    } catch {
      window.open(url, '_blank', 'noopener');
    } finally {
      if (!this.destroyed) {
        this.downloadingPdf.set(false);
      }
    }
  }

  private async loadPdf(url: string | null): Promise<void> {
    const seq = ++this.loadSequence;
    this.cancelPendingLoad();
    this.clearRenderedCanvases();
    this.revokeBlobUrl();
    this.pdfBlob = null;
    this.renderedWithCanvas.set(false);
    this.fallbackIframeUrl.set(null);
    this.pdfError.set('');

    if (!url || typeof window === 'undefined') {
      return;
    }

    this.loadingPdf.set(true);
    const controller = new AbortController();
    this.activeController = controller;

    try {
      const bytes = await this.fetchPdfBytesWithRetry(url, controller.signal);
      if (this.destroyed || seq !== this.loadSequence) return;

      const blob = new Blob([bytes.slice().buffer], { type: 'application/pdf' });
      this.pdfBlob = blob;
      this.blobUrl = URL.createObjectURL(blob);

      const rendered = await this.renderPdfToCanvases(bytes, seq);
      if (this.destroyed || seq !== this.loadSequence) return;

      if (rendered) {
        this.renderedWithCanvas.set(true);
      } else {
        this.fallbackIframeUrl.set(
          this.sanitizer.bypassSecurityTrustResourceUrl(
            `${this.blobUrl}#view=FitH&toolbar=0&navpanes=0&scrollbar=0`,
          ),
        );
      }
    } catch (error) {
      if (this.destroyed || seq !== this.loadSequence) return;
      if ((error as { name?: string })?.name === 'AbortError') return;
      this.pdfError.set('L’aperçu du PDF n’a pas pu être chargé. Vous pouvez le télécharger ou le réessayer.');
    } finally {
      if (!this.destroyed && seq === this.loadSequence) {
        this.loadingPdf.set(false);
      }
    }
  }

  private async fetchPdfBlob(url: string): Promise<Blob> {
    const bytes = await this.fetchPdfBytesWithRetry(url);
    return new Blob([bytes.slice().buffer], { type: 'application/pdf' });
  }

  private async fetchPdfBytesWithRetry(url: string, signal?: AbortSignal): Promise<Uint8Array> {
    const delays = [0, 450, 900];
    let lastError: unknown;

    for (const delay of delays) {
      if (delay > 0) {
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      try {
        const response = await fetch(url, { cache: 'no-store', signal });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const buffer = await response.arrayBuffer();
        if (!buffer.byteLength) {
          throw new Error('Empty PDF response');
        }
        return new Uint8Array(buffer);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          throw err;
        }
        lastError = err;
      }
    }

    throw lastError ?? new Error('PDF fetch failed');
  }

  private async renderPdfToCanvases(bytes: Uint8Array, seq: number): Promise<boolean> {
    const container = this.pagesContainer?.nativeElement;
    if (!container || typeof document === 'undefined') {
      return false;
    }

    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc =
        typeof document !== 'undefined'
          ? new URL('assets/pdf.worker.min.mjs', document.baseURI).href
          : 'assets/pdf.worker.min.mjs';

      const loadingTask = pdfjs.getDocument({ data: bytes.slice(0) });
      const pdfDoc = await loadingTask.promise;
      this.activePdfDoc = pdfDoc;

      if (this.destroyed || seq !== this.loadSequence) {
        void pdfDoc.destroy?.();
        return false;
      }

      container.innerHTML = '';
      const containerWidth = Math.max(container.clientWidth - 16, 480);
      const outputScale = Math.min(window.devicePixelRatio || 1, 2);

      for (let pageNumber = 1; pageNumber <= pdfDoc.numPages; pageNumber++) {
        if (this.destroyed || seq !== this.loadSequence) {
          return false;
        }

        const page = await pdfDoc.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = containerWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.className = 'pdf-canvas-page';
        canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
        canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
        canvas.style.width = '100%';
        canvas.style.height = 'auto';

        const context = canvas.getContext('2d');
        if (!context) {
          return false;
        }

        await page.render({
          canvasContext: context,
          viewport,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
        }).promise;

        if (this.destroyed || seq !== this.loadSequence) {
          return false;
        }

        container.appendChild(canvas);
      }

      return pdfDoc.numPages > 0;
    } catch {
      return false;
    }
  }

  private clearRenderedCanvases(): void {
    const container = this.pagesContainer?.nativeElement;
    if (container) {
      container.innerHTML = '';
    }
    if (this.activePdfDoc?.destroy) {
      void this.activePdfDoc.destroy();
    }
    this.activePdfDoc = null;
  }

  private cancelPendingLoad(): void {
    this.activeController?.abort();
    this.activeController = null;
  }

  private revokeBlobUrl(): void {
    if (this.blobUrl) {
      URL.revokeObjectURL(this.blobUrl);
      this.blobUrl = null;
    }
  }
}

import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { RegistrationService } from '../../../services/registration.service';
import { EventSignupComponent } from './event-signup.component';
import { WorkshopSignupComponent } from './workshop-signup.component';

describe('Signup PDF confirmation flow (zoneless)', () => {
  const originalFetch = globalThis.fetch;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:http://localhost/test-pdf');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it('displays the PDF preview after workshop registration in zoneless mode', async () => {
    const registerSpy = vi.fn(async () => ({
      pdfUrl: 'https://api.example.test/storage/pdfs/workshops/workshop-inscription-1-42.pdf',
    }));
    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%test');
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => pdfBytes.buffer.slice(0),
    })) as unknown as typeof fetch;

    await TestBed.configureTestingModule({
      imports: [WorkshopSignupComponent],
      providers: [{ provide: RegistrationService, useValue: { register: registerSpy } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(WorkshopSignupComponent);
    const component = fixture.componentInstance;
    component.workshop = { id: 1, title: 'Poterie créative' };
    component.form = {
      lastName: 'Ben Ali',
      firstName: 'Sara',
      phone: '+216 99 111 222',
      age: 20,
      gender: 'female',
      address: 'Jarzouna',
      parentName: '',
    };

    fixture.detectChanges();
    await component.submit();
    await fixture.whenStable();
    fixture.detectChanges();

    // Allow microtasks from PDF fetch & fallback rendering to settle
    await new Promise((resolve) => setTimeout(resolve, 30));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(registerSpy).toHaveBeenCalledOnce();
    expect(el.querySelector('app-signup-pdf-confirmation')).toBeTruthy();
    expect(el.textContent).toContain('Inscription enregistrée');
    expect(el.querySelector('.pdf-preview, .pdf-canvas-page')).toBeTruthy();
    expect(el.querySelector('.pdf-link')?.textContent).toContain('Télécharger le PDF');
  });

  it('displays the PDF preview after event participation in zoneless mode', async () => {
    const registerSpy = vi.fn(async () => ({
      pdfUrl: 'https://api.example.test/storage/pdfs/events/event-inscription-2-99.pdf',
    }));
    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%test');
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => pdfBytes.buffer.slice(0),
    })) as unknown as typeof fetch;

    await TestBed.configureTestingModule({
      imports: [EventSignupComponent],
      providers: [{ provide: RegistrationService, useValue: { register: registerSpy } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(EventSignupComponent);
    const component = fixture.componentInstance;
    component.event = { id: 2, title: 'Soirée Aquarelle', capacity: 20, participants: 5 };
    component.form = {
      lastName: 'Trabelsi',
      firstName: 'Nour',
      phone: '+216 55 123 456',
      age: 18,
      gender: 'female',
      placeCount: 2,
      parentName: '',
    };

    fixture.detectChanges();
    await component.submit();
    await fixture.whenStable();
    fixture.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 30));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(registerSpy).toHaveBeenCalledOnce();
    expect(el.querySelector('app-signup-pdf-confirmation')).toBeTruthy();
    expect(el.textContent).toContain('Places réservées');
    expect(el.querySelector('.pdf-preview, .pdf-canvas-page')).toBeTruthy();
    expect(el.querySelector('.pdf-link')?.textContent).toContain('Télécharger le PDF');
  });

  it('automatically transitions out of "Enregistrement…" without manual detectChanges in zoneless mode', async () => {
    const registerSpy = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 15));
      return {
        pdfUrl: 'https://api.example.test/storage/pdfs/workshops/workshop-inscription-1-77.pdf',
      };
    });
    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%test');
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      arrayBuffer: async () => pdfBytes.buffer.slice(0),
    })) as unknown as typeof fetch;

    await TestBed.configureTestingModule({
      imports: [WorkshopSignupComponent],
      providers: [{ provide: RegistrationService, useValue: { register: registerSpy } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(WorkshopSignupComponent);
    fixture.autoDetectChanges(true);

    const component = fixture.componentInstance;
    component.workshop = { id: 1, title: 'Dessin libre' };
    component.form = {
      lastName: 'Khelifi',
      firstName: 'Youssef',
      phone: '+216 22 333 444',
      age: 19,
      gender: 'male',
      address: 'Bizerte',
      parentName: '',
    };

    const submitPromise = component.submit();
    await fixture.whenStable();
    await submitPromise;
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 40));
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).not.toContain('Enregistrement…');
    expect(el.querySelector('app-signup-pdf-confirmation')).toBeTruthy();
    expect(el.querySelector('.pdf-preview, .pdf-canvas-page')).toBeTruthy();
  });
});

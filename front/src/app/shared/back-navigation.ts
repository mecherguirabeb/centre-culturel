import { Location } from '@angular/common';
import { Router } from '@angular/router';

/** Retour à la page précédente du site ; repli sur la liste si la page a été ouverte directement. */
export function goBackOr(location: Location, router: Router, fallback: string): void {
  const navigationId = Number((history.state as { navigationId?: number } | null)?.navigationId ?? 1);
  if (navigationId > 1) {
    location.back();
  } else {
    void router.navigate([fallback]);
  }
}
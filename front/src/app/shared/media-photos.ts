/** Réunit couverture, image principale et galerie en une liste de photos uniques et non vides. */
export function uniquePhotos(item: any): string[] {
  if (!item) return [];
  const gallery = Array.isArray(item.gallery) ? item.gallery : [];
  const list = [item.cover, item.image, ...gallery]
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean);
  return [...new Set(list)];
}
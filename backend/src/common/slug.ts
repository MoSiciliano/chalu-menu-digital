/** "Scón de Ñoquis" → "scon-de-noquis". */
export function aSlug(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
}

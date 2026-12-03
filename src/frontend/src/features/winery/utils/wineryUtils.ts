/**
 * Obtiene las 2 iniciales representativas de una bodega a partir de su nombre.
 */
export function getWineryInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'BO';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Devuelve la etiqueta en español y clases de badge según el tipo de vino.
 */
export function getWineTypeBadge(type?: string): { label: string; className: string } {
  switch (type?.toLowerCase()) {
    case 'red':
      return { label: 'Tinto', className: 'bg-rose-950/40 text-rose-300 border-rose-900/40' };
    case 'white':
      return { label: 'Blanco', className: 'bg-amber-950/30 text-amber-200 border-amber-900/40' };
    case 'rose':
      return { label: 'Rosado', className: 'bg-pink-950/30 text-pink-300 border-pink-900/40' };
    case 'sparkling':
      return {
        label: 'Espumoso',
        className: 'bg-yellow-950/30 text-yellow-200 border-yellow-900/40',
      };
    case 'orange':
      return {
        label: 'Naranjo',
        className: 'bg-orange-950/30 text-orange-300 border-orange-900/40',
      };
    default:
      return { label: type || 'Vino', className: 'bg-stone-900 text-neutral-300 border-white/10' };
  }
}

// Versión de la app. Cada compilación tiene la suya (la define vite.config.ts).
// Al conectarse, el jugador manda su versión y el anfitrión la compara con la propia:
// si no coinciden, no lo deja entrar y le dice quién tiene que actualizar.

declare const __BUILD__: { at: number; id: string };

export const BUILD: { at: number; id: string } = typeof __BUILD__ !== 'undefined' ? __BUILD__ : { at: 0, id: 'local' };

/** Texto corto para mostrar, por ejemplo "1 dic, 14:05 · 3166774". */
export function versionLabel(b = BUILD): string {
  if (!b.at) return 'desarrollo';
  const d = new Date(b.at);
  const fecha = d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  return `${fecha}, ${hora}${b.id !== 'local' ? ' · ' + b.id : ''}`;
}

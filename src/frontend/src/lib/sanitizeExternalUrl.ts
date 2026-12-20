/**
 * Normaliza y valida una URL externa proveniente de la API.
 * - Aplica trim y antepone https:// si no hay protocolo.
 * - Solo permite los protocolos http: y https:.
 * @returns URL absoluta segura o null si es inválida o usa otro protocolo.
 */
export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

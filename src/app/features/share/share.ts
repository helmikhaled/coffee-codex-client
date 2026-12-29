/** What is shared. The site's analytics counts visits by it, without knowing who shared. */
export type Shared = 'drink' | 'recipe' | 'cup';

/** Phones and tablets have a share menu with the person's own apps. Elsewhere the link is copied. */
export function hasShareMenu(): boolean {
  return !!globalThis.navigator?.share && !!globalThis.matchMedia?.('(pointer: coarse)').matches;
}

export function shareUrl(path: string, shared: Shared): string {
  return `${location.origin}${path}?ref=share&c=${shared}`;
}

/** False when the share menu could not be opened. Closing it is not a problem. */
export async function openShareMenu(data: ShareData): Promise<boolean> {
  try {
    await navigator.share(data);
    return true;
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError';
  }
}

export async function copyLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

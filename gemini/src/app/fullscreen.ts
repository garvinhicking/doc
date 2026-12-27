/**
 * Browser Fullscreen API helper with safe fallback when blocked or unsupported.
 */
export function isFullscreenSupported(): boolean {
  return (
    typeof document !== 'undefined' &&
    typeof document.documentElement?.requestFullscreen === 'function'
  );
}

export function isFullscreenActive(): boolean {
  return typeof document !== 'undefined' && Boolean(document.fullscreenElement);
}

export async function toggleFullscreen(
  target: HTMLElement = document.documentElement,
): Promise<boolean> {
  if (!isFullscreenSupported()) return false;
  try {
    if (isFullscreenActive()) {
      await document.exitFullscreen();
      return false;
    }
    await target.requestFullscreen();
    return true;
  } catch {
    return isFullscreenActive();
  }
}

/** The address that opens one puzzle, or the start page; whatever else stood in the address is left out. */
export function linkTo(address: string, id?: string): string {
  const { origin, pathname } = new URL(address);
  return `${origin}${pathname}${id ? `?puzzle=${id}` : ''}`;
}

export type Shared = 'shared' | 'copied' | 'cancelled' | 'failed';
/** What the device offers comes first, then the clipboard. */
export async function share(title: string, url: string, device: Pick<Navigator, 'clipboard'> & { share?: Navigator['share'] } = navigator): Promise<Shared> {
  if (device.share) {
    try {
      await device.share({ title, url });
      return 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'cancelled';
    }
  }
  try {
    // Missing without https.
    await device.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}

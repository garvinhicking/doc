import { describe, expect, it, vi } from 'vitest';
import { linkTo, share } from '../../src/app/share';

const fails = (name: string) => vi.fn(() => Promise.reject(Object.assign(new Error('no'), { name })));
const works = () => vi.fn(() => Promise.resolve());
const device = (writeText: () => Promise<void>, sheet?: () => Promise<void>) => ({ clipboard: { writeText } as unknown as Clipboard, ...(sheet && { share: sheet }) });

describe('sharing', () => {
  it('links lead to one puzzle and carry nothing else along', () => {
    expect(linkTo('https://a.b/spiel/?debug&seed=3&puzzle=ent/finale#x', 'race/race')).toBe('https://a.b/spiel/?puzzle=race/race');
    expect(linkTo('http://localhost:4173/index.html?place=hospital')).toBe('http://localhost:4173/index.html');
  });
  it('uses the sheet of the device, and the clipboard without one or if it is broken', async () => {
    const [copy, sheet] = [works(), works()];
    expect([await share('t', 'u', device(copy, sheet)), copy.mock.calls.length]).toEqual(['shared', 0]);
    expect(sheet).toHaveBeenCalledWith({ title: 't', url: 'u' });
    expect(await share('t', 'u', device(copy))).toBe('copied');
    expect(copy).toHaveBeenCalledWith('u');
    expect(await share('t', 'u', device(works(), fails('NotAllowedError')))).toBe('copied');
  });
  it('copies nothing behind the back of whoever changed their mind', async () => {
    const copy = works();
    expect([await share('t', 'u', device(copy, fails('AbortError'))), copy.mock.calls.length]).toEqual(['cancelled', 0]);
    expect(await share('t', 'u', device(fails('NotAllowedError')))).toBe('failed');
    expect(await share('t', 'u', {} as Navigator)).toBe('failed');
  });
});

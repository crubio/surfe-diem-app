import { describe, it, expect, beforeEach, vi } from 'vitest';

const load = async (html: string, path: string) => {
  vi.resetModules();
  document.body.innerHTML = html ? `<div id="root">${html}</div>` : '<div id="root"></div>';
  window.history.pushState({}, '', path);
  return (await import('../static-content')).getStaticContentFor;
};

describe('getStaticContentFor', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('returns captured html for the initial path', async () => {
    const get = await load('<h1>Spot</h1>', '/spot/foo');
    expect(get('/spot/foo')).toBe('<h1>Spot</h1>');
  });
  it('ignores a trailing slash', async () => {
    const get = await load('<h1>Spot</h1>', '/spot/foo/');
    expect(get('/spot/foo')).toBe('<h1>Spot</h1>');
    expect(get('/spot/foo/')).toBe('<h1>Spot</h1>');
  });
  it('returns null for another path', async () => {
    const get = await load('<h1>Spot</h1>', '/spot/foo');
    expect(get('/spot/bar')).toBeNull();
  });
  it('returns null when root was empty', async () => {
    const get = await load('', '/spot/foo');
    expect(get('/spot/foo')).toBeNull();
  });
});

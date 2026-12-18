import { isSafeUrl } from '../markdown';

describe('isSafeUrl', () => {
  it('allows site paths and http(s), and rejects protocol-relative, backslash and script URLs', () => {
    const allowed = ['/spot/steamer-lane', 'https://x.y', '/%5Cevil.com'];
    const rejected = ['/\\evil.com', '//evil.com', 'javascript:alert(1)', 'data:text/html,x'];
    allowed.forEach((u) => expect(isSafeUrl(u)).toBe(true));
    rejected.forEach((u) => expect(isSafeUrl(u)).toBe(false));
  });
});

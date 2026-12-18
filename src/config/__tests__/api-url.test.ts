import { apiUrl } from 'config';

describe('apiUrl', () => {
  it('joins base and path with one slash, whether or not the base ends in one', () => {
    expect(apiUrl('/api/v1/ask/status', 'https://api.surfe-diem.com/')).toBe('https://api.surfe-diem.com/api/v1/ask/status');
    expect(apiUrl('/api/v1/ask/status', 'https://api.surfe-diem.com')).toBe('https://api.surfe-diem.com/api/v1/ask/status');
    expect(apiUrl('/api/v1/ask', '')).toBe('/api/v1/ask');
  });
});

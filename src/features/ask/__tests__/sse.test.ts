import { parseSSE, SSERecord } from '../sse';
import { streamOf } from './helpers';

const collect = async (chunks: string[]) => {
  const out: SSERecord[] = [];
  for await (const r of parseSSE(streamOf(chunks))) out.push(r);
  return out;
};

describe('parseSSE', () => {
  it('parses multiple events in one chunk', async () => {
    expect(await collect(['event: a\ndata: 1\n\nevent: b\ndata: 2\n\n'])).toEqual([
      { event: 'a', data: '1' },
      { event: 'b', data: '2' },
    ]);
  });

  it('handles chunks split mid-line', async () => {
    expect(await collect(['eve', 'nt: te', 'xt\nda', 'ta: {"x":1}\n', '\n'])).toEqual([
      { event: 'text', data: '{"x":1}' },
    ]);
  });

});

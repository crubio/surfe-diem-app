/** One parsed Server-Sent Event: the `event:` name (default "message") and its raw `data:` string. */
export interface SSERecord {
  event: string;
  data: string;
}

/**
 * Parses an SSE byte stream into records. Handles chunks split anywhere (mid-line, mid-UTF-8),
 * several events per chunk, CRLF / CR / LF line endings, multi-line `data:`, comment lines,
 * and a final event that is not followed by a blank line.
 */
export async function* parseSSE(body: ReadableStream<Uint8Array>): AsyncGenerator<SSERecord> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let event = '';
  let data: string[] = [];

  const handleLine = (line: string): SSERecord | null => {
    if (line === '') {
      if (data.length === 0 && event === '') return null;
      const record = { event: event || 'message', data: data.join('\n') };
      event = '';
      data = [];
      return record;
    }
    if (line.startsWith(':')) return null;
    const idx = line.indexOf(':');
    const field = idx === -1 ? line : line.slice(0, idx);
    let value = idx === -1 ? '' : line.slice(idx + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
    return null;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      // A trailing CR may be half of a CRLF split across chunks; hold it back until more data arrives.
      const held = !done && buffer.endsWith('\r') ? '\r' : '';
      const text = held ? buffer.slice(0, -1) : buffer;
      const lines = text.split(/\r\n|\r|\n/);
      buffer = (lines.pop() ?? '') + held;
      for (const line of lines) {
        const record = handleLine(line);
        if (record) yield record;
      }
      if (done) break;
    }
    if (buffer !== '') {
      const record = handleLine(buffer);
      if (record) yield record;
    }
    // Trailing event without a closing blank line.
    const last = handleLine('');
    if (last) yield last;
  } finally {
    reader.releaseLock();
  }
}

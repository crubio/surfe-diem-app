import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@mui/material';

const INLINE = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * True for http(s) URLs and site-relative paths ("/spot/x"). Any whitespace, control character or
 * backslash rejects the URL (browsers read "\\" as "/" and strip tabs/newlines from schemes). A
 * relative path is "/" plus a character that is not "/" or "\\"; percent-encoded backslashes
 * ("/%5Cx") stay allowed because they are not decoded into a host.
 */
export const isSafeUrl = (url: string): boolean => {
  // eslint-disable-next-line no-control-regex
  if (/[\\\s\u0000-\u001f\u007f-\u009f]/.test(url)) return false;
  return /^https?:\/\/[^/]/i.test(url) || /^\/[^/\\]/.test(url);
};

/** Renders **bold** and [text](url) inside one line; anything else stays plain text. */
const renderInline = (text: string, keyPrefix: string): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    const start = m.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    const key = `${keyPrefix}-${i++}`;
    if (m[1] !== undefined) {
      out.push(<strong key={key}>{m[1]}</strong>);
    } else if (isSafeUrl(m[3])) {
      out.push(
        m[3].startsWith('/') ? (
          <Link key={key} component={RouterLink} to={m[3]} color="inherit" underline="always">
            {m[2]}
          </Link>
        ) : (
          <Link key={key} href={m[3]} target="_blank" rel="noopener noreferrer" color="inherit" underline="always">
            {m[2]}
          </Link>
        ),
      );
    } else {
      out.push(m[2]);
    }
    last = start + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

type Block =
  | { type: 'p'; lines: string[] }
  | { type: 'ul' | 'ol'; items: string[] };

const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;

const toBlocks = (src: string): Block[] => {
  const blocks: Block[] = [];
  for (const line of src.replace(/\r\n?/g, '\n').split('\n')) {
    if (line.trim() === '') {
      blocks.push({ type: 'p', lines: [] }); // paragraph break marker, dropped below
      continue;
    }
    const ul = BULLET.exec(line);
    const ol = ul ? null : NUMBERED.exec(line);
    const kind = ul ? 'ul' : ol ? 'ol' : 'p';
    const text = (ul ?? ol)?.[1] ?? line.trim();
    const prev = blocks[blocks.length - 1];
    if (kind === 'p') {
      if (prev && prev.type === 'p' && prev.lines.length > 0) prev.lines.push(text);
      else blocks.push({ type: 'p', lines: [text] });
    } else if (prev && prev.type === kind) {
      prev.items.push(text);
    } else {
      blocks.push({ type: kind, items: [text] });
    }
  }
  return blocks.filter((b) => b.type !== 'p' || b.lines.length > 0);
};

/**
 * Minimal markdown for model answers: paragraphs, **bold**, bullet and numbered lists, and
 * [links](url). Output is React elements only, never raw HTML.
 */
export const Markdown: React.FC<{ text: string }> = ({ text }) => (
  <>
    {toBlocks(text).map((b, i) => {
      if (b.type === 'p') {
        return (
          <p key={i} style={{ margin: 0 }}>
            {b.lines.map((l, j) => (
              <React.Fragment key={j}>
                {j > 0 && ' '}
                {renderInline(l, `${i}-${j}`)}
              </React.Fragment>
            ))}
          </p>
        );
      }
      const List = b.type;
      return (
        <List key={i} style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {b.items.map((it, j) => (
            <li key={j}>{renderInline(it, `${i}-${j}`)}</li>
          ))}
        </List>
      );
    })}
  </>
);

/** Plain-text form of an answer for the clipboard: no ** or link syntax, list items kept as "- " / "1. " lines. */
export const toPlainText = (src: string): string => {
  const inline = (t: string) => t.replace(INLINE, (_m, bold, label) => bold ?? label);
  return toBlocks(src)
    .map((b) => {
      if (b.type === 'p') return b.lines.map(inline).join(' ');
      return b.items.map((it, i) => `${b.type === 'ol' ? `${i + 1}.` : '-'} ${inline(it)}`).join('\n');
    })
    .join('\n\n');
};

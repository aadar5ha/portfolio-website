import { Fragment, type ReactNode } from 'react';

/** **bold**, *italic*, `code` and [links](https://…). Text is never treated as HTML, so nothing typed in the dashboard can run as code. */
function inline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g)
    .map((t, i) => {
      const link = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/.exec(t);
      if (link)
        return (
          <a key={i} className="link" href={link[2]} target="_blank" rel="noopener noreferrer">
            {link[1]}
          </a>
        );
      if (/^\*\*.+\*\*$/.test(t)) return <strong key={i}>{t.slice(2, -2)}</strong>;
      if (/^`.+`$/.test(t)) return <code key={i}>{t.slice(1, -1)}</code>;
      if (/^\*.+\*$/.test(t)) return <em key={i}>{t.slice(1, -1)}</em>;
      return t;
    });
}
const HEAD = /^#{1,4}\s*([^#\s].*)$/;
const PICTURE = /^\[(?:screenshot|picture|image) (\d+)\]$/i;
const kind = (l: string) =>
  HEAD.test(l) && !/\s#\S/.test(l)
    ? 'head'
    : /^\s*[-*]\s+/.test(l)
      ? 'ul'
      : /^\s*\d{1,2}[.)]\s+/.test(l)
        ? 'ol'
        : /^>\s?/.test(l)
          ? 'quote'
          : PICTURE.test(l)
            ? 'picture'
            : 'p';
type Picture = (n: number) => ReactNode;
/** Lines of the same kind belong together. A blank line, or a line of another kind, starts something new. */
const blocks = (text: string, picture?: Picture) =>
  text
    .split(/\n\s*\n/)
    .filter((b) => b.trim())
    .flatMap((block, i) => {
      const groups: [string, string[]][] = [];
      for (const l of block
        .trim()
        .split('\n')
        .map((x) => x.trimEnd())) {
        const k = kind(l);
        const last = groups.at(-1);
        if (last?.[0] === k && k !== 'head') last[1].push(l);
        else groups.push([k, [l]]);
      }
      return groups.map(([k, lines], j) => {
        const key = `${i}-${j}`;
        const broken = (l: string[]) =>
          l.flatMap((x, n) => (n ? [<br key={`b${n}`} />, ...inline(x)] : inline(x)));
        if (k === 'head') return <h4 key={key}>{inline(HEAD.exec(lines[0])![1])}</h4>;
        if (k === 'ul')
          return (
            <ul key={key} className="bullets">
              {lines.map((l, n) => (
                <li key={n}>{inline(l.replace(/^\s*[-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        if (k === 'ol')
          return (
            <ol key={key} className="bullets" start={parseInt(lines[0], 10)}>
              {lines.map((l, n) => (
                <li key={n}>{inline(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>
              ))}
            </ol>
          );
        if (k === 'quote')
          return <blockquote key={key}>{broken(lines.map((l) => l.replace(/^>\s?/, '')))}</blockquote>;
        if (k === 'picture' && picture)
          return (
            <Fragment key={key}>
              {lines.map((l, n) => (
                <Fragment key={n}>{picture(Number(PICTURE.exec(l)![1]))}</Fragment>
              ))}
            </Fragment>
          );
        return <p key={key}>{broken(lines)}</p>;
      });
    });
const CODE = /^```.*\n([\s\S]*?)\n?^```[ \t]*$/m;
/** A small, safe part of Markdown: paragraphs, headings (#), lists (- item, 1. item), tips (>), code between two lines of ``` and the inline marks above. `picture` shows a screenshot where the text asks for one. */
export const Markdown = ({ text, picture }: { text: string; picture?: Picture }) => (
  <>
    {text.split(CODE).map((part, i) =>
      i % 2 ? (
        <pre key={i}>
          <code>{part}</code>
        </pre>
      ) : (
        <Fragment key={i}>{blocks(part, picture)}</Fragment>
      ),
    )}
  </>
);
/** The words alone, for a short preview. */
export const words = (text: string) =>
  text
    .split(CODE)
    .filter((_, i) => !(i % 2))
    .join('\n')
    .split('\n')
    .filter((l) => !['head', 'picture'].includes(kind(l.trimEnd())))
    .map((l) => {
      const t = l.replace(/^\s*(?:[-*>]|\d{1,2}[.)])\s+/, '').trim();
      return t !== l.trim() && /[\p{L}\p{N}]$/u.test(t) ? `${t},` : t;
    })
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/,$/, '');
/** The screenshots the text places itself. */
export const placed = (text: string) =>
  text.split('\n').flatMap((l) => {
    const m = PICTURE.exec(l.trimEnd());
    return m ? [Number(m[1])] : [];
  });

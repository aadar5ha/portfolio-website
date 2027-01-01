import { Fragment, type ReactNode } from 'react';

/*
 * A small, safe part of Markdown. Text is never treated as HTML, so nothing typed in the dashboard can run as code.
 *
 *   # Heading          - item          > tip          **bold**   `code`
 *   [screenshot 1]     1. item         ```            *italic*   [link](https://…)
 *
 * "-item" without the space works too. Options of a command, such as -p or -sV, keep their dash.
 */

type Kind = 'heading' | 'bullets' | 'numbers' | 'tip' | 'picture' | 'text';
interface Block {
  kind: Kind;
  lines: string[];
}
/** Shows the screenshot with this number, where the text asks for one. */
type ShowPicture = (number: number) => ReactNode;

const HEADING = /^#{1,4}\s*([^#\s].*)$/;
const HASHTAG = /\s#\S/;
const BULLET = /^\s*[-*]\s+/;
const NUMBER = /^\s*\d{1,2}[.)]\s+/;
const TIP = /^>\s?/;
const PICTURE = /^\[(?:screenshot|picture|image) (\d+)\]$/i;
/** Code stands between two lines of ```. Splitting by this puts the code at every odd place. */
const CODE = /^```.*\n([\s\S]*?)\n?^```[ \t]*$/m;
const LINK = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/;
/** A dash right before a word. */
const TIGHT = /^(\s*)-(?=\p{L}[\p{L}\p{M}])/gmu;
/** A dash before a single letter, or before small and large letters mixed: an option, not a list. */
const OPTION = /^\s*-(?:\p{L}(?![\p{L}\p{M}'’])|\p{L}*\p{Ll}\p{Lu})/mu;
const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g;

const PARAGRAPHS = /\n\s*\n/;

/** Gives "-item" the space that makes it a list. A paragraph with options in it stays as it was written. */
const spaced = (paragraph: string) => (OPTION.test(paragraph) ? paragraph : paragraph.replace(TIGHT, '$1- '));

function kindOf(line: string): Kind {
  if (HEADING.test(line) && !HASHTAG.test(line)) return 'heading';
  if (BULLET.test(line)) return 'bullets';
  if (NUMBER.test(line)) return 'numbers';
  if (TIP.test(line)) return 'tip';
  if (PICTURE.test(line)) return 'picture';
  return 'text';
}

/** Lines of the same kind belong together. A blank line, or a line of another kind, starts something new. */
function blocksOf(text: string): Block[] {
  return text.split(PARAGRAPHS).flatMap((paragraph) => {
    const blocks: Block[] = [];
    if (!paragraph.trim()) return blocks;
    for (const raw of spaced(paragraph).trim().split('\n')) {
      const line = raw.trimEnd();
      const kind = kindOf(line);
      const last = blocks.at(-1);
      if (last?.kind === kind && kind !== 'heading') last.lines.push(line);
      else blocks.push({ kind, lines: [line] });
    }
    return blocks;
  });
}

/** Bold, italic, code and links inside a line. */
function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const link = LINK.exec(part);
    if (link) {
      return (
        <a key={i} className="link" href={link[2]} target="_blank" rel="noopener noreferrer">
          {link[1]}
        </a>
      );
    }
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (/^`.+`$/.test(part)) return <code key={i}>{part.slice(1, -1)}</code>;
    if (/^\*.+\*$/.test(part)) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

const withBreaks = (lines: string[]) =>
  lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {inline(line)}
    </Fragment>
  ));

const items = (lines: string[], mark: RegExp) =>
  lines.map((line, i) => <li key={i}>{inline(line.replace(mark, ''))}</li>);

function show({ kind, lines }: Block, picture?: ShowPicture): ReactNode {
  switch (kind) {
    case 'heading':
      return <h4>{inline(HEADING.exec(lines[0])![1])}</h4>;
    case 'bullets':
      return <ul className="bullets">{items(lines, BULLET)}</ul>;
    case 'numbers':
      return (
        <ol className="bullets" start={parseInt(lines[0], 10)}>
          {items(lines, NUMBER)}
        </ol>
      );
    case 'tip':
      return <blockquote>{withBreaks(lines.map((line) => line.replace(TIP, '')))}</blockquote>;
    case 'picture':
      if (picture) {
        return lines.map((line, i) => <Fragment key={i}>{picture(Number(PICTURE.exec(line)![1]))}</Fragment>);
      }
  }
  return <p>{withBreaks(lines)}</p>;
}

export const Markdown = ({ text, picture }: { text: string; picture?: ShowPicture }) =>
  text.split(CODE).map((part, i) =>
    i % 2 ? (
      <pre key={i}>
        <code>{part}</code>
      </pre>
    ) : (
      <Fragment key={i}>
        {blocksOf(part).map((block, j) => (
          <Fragment key={j}>{show(block, picture)}</Fragment>
        ))}
      </Fragment>
    ),
  );

/** The words alone, for a short preview: no headings, pictures or code. List items are joined with commas. */
export function words(text: string) {
  const plain = text.split(CODE).filter((_, i) => i % 2 === 0);
  const lines = plain
    .flatMap((part) => part.split(PARAGRAPHS).map(spaced))
    .join('\n')
    .split('\n');
  return lines
    .filter((line) => !['heading', 'picture'].includes(kindOf(line.trimEnd())))
    .map((line) => {
      const bare = line.replace(/^\s*(?:[-*>]|\d{1,2}[.)])\s+/, '').trim();
      const isItem = bare !== line.trim();
      return isItem && /[\p{L}\p{N}]$/u.test(bare) ? `${bare},` : bare;
    })
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/,$/, '');
}

/** The numbers of the screenshots the text places itself. */
export const placed = (text: string) =>
  text.split('\n').flatMap((line) => {
    const match = PICTURE.exec(line.trimEnd());
    return match ? [Number(match[1])] : [];
  });

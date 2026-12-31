/** Checking, cleaning and comparing content. Shared by the dashboard, the server and the build, so they always agree. */
import {
  CHECKPOINT,
  COLLECTIONS,
  CONTACT,
  CV,
  FOOTER,
  LINK,
  LOOK,
  PROFILE,
  ROLES,
  SECTION_IDS,
  WELCOME,
  type CollectionKey,
  type Content,
  type Field,
  type SectionId,
} from './schema.ts';

export interface Problem {
  where: string;
  page: string;
  id?: string;
  message: string;
}
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const list = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
/** Trims, limits the length and removes invisible control characters. Line breaks are kept. */
const str = (v: unknown, max = 200): string | null =>
  (typeof v === 'string' &&
    v
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '')
      .trim()
      .slice(0, max)) ||
  null;

/** Files the dashboard uploads are named like this. The last pattern covers images that ship with the code. */
const UPLOAD = /^uploads\/([0-9a-f]{12}-[a-z0-9-]{1,60}\.(?:png|jpg|webp|pdf|docx))$/;
const SHIPPED = /^projects\/[a-z0-9-]+\.(?:png|jpg|webp)$/;
const path = (v: unknown) => (typeof v === 'string' && (UPLOAD.test(v) || SHIPPED.test(v)) ? v : null);

export const goodUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password;
  } catch {
    return false;
  }
};
export const goodEmail = (v: string) => /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]{2,}$/.test(v);

function value(f: Field, v: unknown): unknown {
  switch (f.type) {
    case 'toggle':
      return f.key === 'visible' ? v !== false : v === true;
    case 'year':
      return Number.isInteger(v) && (v as number) >= 1950 && (v as number) <= 2100 ? v : null;
    case 'percent':
      return Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 100 ? v : null;
    case 'month':
      return typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v : null;
    case 'select':
      return f.options!.some(([o]) => o === v) ? v : f.options![0][0];
    case 'tags':
      return [
        ...new Set(
          list(v, 40)
            .map((t) => str(t, 60))
            .filter(Boolean),
        ),
      ];
    case 'projects':
      return list(v, 40)
        .map((t) => str(t, 40))
        .filter(Boolean);
    case 'image':
      return path(v) && !/\.(pdf|docx)$/.test(v as string) ? v : null;
    case 'file':
      return path(v);
    case 'document':
      return path(v) && /\.(pdf|docx)$/.test(v as string) ? v : null;
    case 'gallery':
      return list(v, 12)
        .map(obj)
        .filter((g) => path(g.file) && !/\.(pdf|docx)$/.test(g.file as string))
        .map((g) => ({ file: g.file, alt: str(g.alt) ?? '' }));
    case 'url':
      return str(v, 500);
    default:
      return str(v, f.max);
  }
}
const fields = (defs: Field[], v: unknown): Obj =>
  Object.fromEntries(defs.map((f) => [f.key, value(f, obj(v)[f.key]) ?? (f.required ? '' : null)]));
const ident = (v: unknown, used: Set<string>) => {
  let id =
    typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) && !used.has(v)
      ? v
      : crypto.randomUUID().slice(0, 8);
  while (used.has(id)) id = crypto.randomUUID().slice(0, 8);
  used.add(id);
  return id;
};

/** Rebuilds content field by field. Anything the schema does not describe is dropped, so nothing unexpected can be stored or published. */
export function clean(input: unknown): Content {
  const c = obj(input);
  const out: Obj = {
    edition: Number.isInteger(c.edition) && (c.edition as number) > 0 ? c.edition : 1,
    profile: fields(PROFILE, c.profile),
  };
  for (const k of Object.keys(COLLECTIONS) as CollectionKey[]) {
    const used = new Set<string>();
    out[k] = list(c[k], 200).map((e) => ({
      id: ident(obj(e).id, used),
      ...fields(COLLECTIONS[k].fields, e),
    }));
  }
  // There used to be a list of documents. A CV that was shown there moves along; one that was hidden stays private, under Uploaded files.
  const shown = list(c.documents, 200)
    .map(obj)
    .find((d) => d.kind === 'cv' && d.visible !== false && d.file);
  Object.assign(out, fields(CV, { cv: c.cv ?? shown?.file }));
  const used = new Set<string>();
  const contact = obj(c.contact);
  const map = obj(c.map);
  out.contact = {
    ...fields(CONTACT, contact),
    links: list(contact.links, 20).map((l) => ({ id: ident(obj(l).id, used), ...fields(LINK, l) })),
  };
  // Before edition 5 there were six islands: Experience was called `services`, skills shared the projects island, and documents had their own.
  const old = (out.edition as number) < 5;
  const points = list(map.checkpoints, 12)
    .map(obj)
    .map((p) => (old && p.id === 'services' ? { ...p, id: 'experience' } : p));
  if (old) points.push({ id: 'services', title: 'Services' }, { id: 'skills', title: 'Skills' });
  if ((out.edition as number) < 7) points.push({ id: 'writeups', title: 'Write-ups' }); // the eighth island arrived with edition 7; it must not start hidden in a saved draft
  const seen = new Map<SectionId, Obj>();
  for (const p of points)
    if (SECTION_IDS.includes(p.id as SectionId) && !seen.has(p.id as SectionId))
      seen.set(p.id as SectionId, p);
  for (const id of SECTION_IDS) if (!seen.has(id)) seen.set(id, { title: id, visible: false });
  out.map = {
    welcome: fields(WELCOME, map.welcome),
    checkpoints: [...seen].map(([id, p]) => ({
      id,
      ...fields(CHECKPOINT, { role: ROLES[id], ...p }),
      visible: p.visible !== false,
    })),
  };
  out.footer = fields(FOOTER, c.footer);
  out.look = fields(LOOK, c.look);
  return out as unknown as Content;
}

/** What must be fixed before publishing. Hidden entries may stay unfinished. */
export function problems(c: Content): Problem[] {
  const out: Problem[] = [];
  const check = (defs: Field[], v: unknown, page: string, name: string, id?: string) =>
    defs.forEach((f) => {
      const x = obj(v)[f.key];
      const add = (message: string) => out.push({ where: name, page, id, message });
      if (f.required && !x) add(`${f.label} is empty.`);
      if (f.type === 'url' && x && !goodUrl(x as string))
        add(`${f.label} must be a full address that starts with https://`);
      if (f.type === 'email' && x && !goodEmail(x as string)) add(`${f.label} is not a valid email address.`);
    });
  check(PROFILE, c.profile, 'profile', 'Profile');
  for (const k of Object.keys(COLLECTIONS) as CollectionKey[]) {
    const { title, fields: defs, label, one } = COLLECTIONS[k];
    (c[k] as unknown as Obj[])
      .filter((e) => e.visible)
      .forEach((e) => {
        const name = `${label}: ${e[title] || `untitled ${one}`}`;
        const add = (message: string) => out.push({ where: name, page: k, id: e.id as string, message });
        check(defs, e, k, name, e.id as string);
        if (k === 'writeups' && !e.body && !e.link) add('Write the text or add a link, or hide this entry.');
        if (k === 'education' && e.startYear && e.endYear && (e.endYear as number) < (e.startYear as number))
          add('The end year is before the start year.');
        if (k === 'career' && e.start && e.end && (e.end as string) < (e.start as string))
          add('The end date is before the start date.');
        if (k === 'projects' && e.start && e.end && (e.end as string) < (e.start as string))
          add('The completion date is before the start date.');
      });
  }
  const names = c.skills.filter((s) => s.visible).map((s) => s.name.toLowerCase());
  names.forEach((n, i) => {
    if (n && names.indexOf(n) !== i)
      out.push({ where: `Skills: ${n}`, page: 'skills', message: 'This skill is listed twice.' });
  });
  check(CONTACT, c.contact, 'contact', 'Contact');
  c.contact.links.forEach((l) => check(LINK, l, 'contact', `Link: ${l.label || 'unnamed'}`));
  const shown = c.map.checkpoints.filter((p) => p.visible);
  if (!shown.length)
    out.push({ where: 'Map', page: 'map', message: 'At least one checkpoint must be visible.' });
  shown.forEach((p) => check(CHECKPOINT, p, 'map', `Checkpoint: ${p.title || p.id}`));
  return out;
}

/** The version visitors get: hidden entries, empty links and malformed addresses are removed. This is the only content that ever reaches GitHub. */
export function publicContent(c: Content): Content {
  const url = (v: string | null) => (v && goodUrl(v) ? v : null);
  const on = <T extends { visible: boolean }>(l: T[]) => l.filter((e) => e.visible);
  const projects = on(c.projects).map((p) => ({ ...p, github: url(p.github), demo: url(p.demo) }));
  const ids = new Set(projects.map((p) => p.id));
  return {
    ...c,
    projects,
    education: on(c.education),
    career: on(c.career),
    skills: on(c.skills).map((s) => ({ ...s, projects: s.projects.filter((p) => ids.has(p)) })),
    achievements: on(c.achievements).map((a) => ({ ...a, link: url(a.link) })),
    contact: {
      ...c.contact,
      email: c.contact.email && goodEmail(c.contact.email) ? c.contact.email : null,
      links: c.contact.links.filter((l) => url(l.url)),
    },
    map: { ...c.map, checkpoints: on(c.map.checkpoints) },
  };
}

/** Joins two sets of changes made to the same content. Entries are matched by id. Where both sides changed the same field, `mine` wins. */
export function merge<T>(before: T, mine: T, theirs: T): T {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (same(mine, before)) return theirs;
  if (same(theirs, before) || same(theirs, mine)) return mine;
  const lists = [before, mine, theirs] as unknown[];
  if (lists.every((l) => Array.isArray(l) && l.every((e) => typeof obj(e).id === 'string'))) {
    const [b, m, t] = lists as { id: string }[][];
    const at = (l: { id: string }[], id: string) => l.find((e) => e.id === id);
    const out: unknown[] = [];
    for (const e of t) {
      const old = at(b, e.id);
      const my = at(m, e.id);
      if (my) out.push(old ? merge(old, my, e) : my);
      else if (!old) out.push(e);
    }
    for (const e of m) if (!at(t, e.id) && !same(at(b, e.id), e)) out.push(e);
    return out as T;
  }
  if (lists.every((v) => v && typeof v === 'object' && !Array.isArray(v)))
    return Object.fromEntries(
      Object.keys(theirs as object).map((k) => [k, merge(obj(before)[k], obj(mine)[k], obj(theirs)[k])]),
    ) as T;
  return mine;
}

/** Every file name the content points to. */
export const filesIn = (c: unknown): string[] => [
  ...new Set([...JSON.stringify(c).matchAll(/"uploads\/([^"]+)"/g)].map((m) => m[1])),
];

/** One fixed spelling of the content, so that the same content always has the same fingerprint. */
export const canonical = (c: unknown): string => JSON.stringify(clean(c));
export async function fingerprint(c: unknown): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(c)));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** A readable list of differences, for the overview and the publish page. */
export interface Change {
  page: string;
  what: string;
  kind: 'added' | 'removed' | 'edited' | 'moved';
}
export function changes(from: Content, to: Content): Change[] {
  const out: Change[] = [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const fieldsOf = (defs: Field[], a: unknown, b: unknown, page: string, name: string) =>
    defs.forEach((f) => {
      if (!same(obj(a)[f.key], obj(b)[f.key]))
        out.push({ page, what: `${name}: ${f.label.toLowerCase()}`, kind: 'edited' });
    });
  const entries = (a: { id: string }[], b: { id: string }[], page: string, name: (e: Obj) => string) => {
    b.forEach((e) => {
      const old = a.find((x) => x.id === e.id);
      if (!old) out.push({ page, what: name(e as unknown as Obj), kind: 'added' });
      else if (!same(old, e)) out.push({ page, what: name(e as unknown as Obj), kind: 'edited' });
    });
    a.forEach((e) => {
      if (!b.some((x) => x.id === e.id)) out.push({ page, what: name(e as unknown as Obj), kind: 'removed' });
    });
    const keep = (l: { id: string }[], o: { id: string }[]) =>
      l.filter((e) => o.some((x) => x.id === e.id)).map((e) => e.id);
    if (!same(keep(a, b), keep(b, a))) out.push({ page, what: 'Order', kind: 'moved' });
  };
  fieldsOf(PROFILE, from.profile, to.profile, 'profile', 'Profile');
  for (const k of Object.keys(COLLECTIONS) as CollectionKey[])
    entries(from[k], to[k], k, (e) => String(e[COLLECTIONS[k].title] || `Untitled ${COLLECTIONS[k].one}`));
  if (from.cv !== to.cv)
    out.push({
      page: 'cv',
      what: 'CV button and file',
      kind: !from.cv ? 'added' : to.cv ? 'edited' : 'removed',
    });
  fieldsOf(CONTACT, from.contact, to.contact, 'contact', 'Contact');
  entries(from.contact.links, to.contact.links, 'contact', (e) => String(e.label || 'Link'));
  fieldsOf(WELCOME, from.map.welcome, to.map.welcome, 'map', 'Welcome');
  entries(from.map.checkpoints, to.map.checkpoints, 'map', (e) => `Checkpoint ${e.title}`);
  fieldsOf(FOOTER, from.footer, to.footer, 'settings', 'Footer');
  fieldsOf(LOOK, from.look, to.look, 'settings', 'Look');
  return out;
}

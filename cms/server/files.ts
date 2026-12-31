import { Refusal, type Env } from './env.ts';

export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  at: number;
  blob: string | null;
}
const MB = 1024 * 1024;
const LIMITS = { image: 5 * MB, document: 10 * MB };
const starts = (b: Uint8Array, ...sig: number[]) => sig.every((x, i) => b[i] === x);
const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
/** Looks at the file's own bytes. The name and the type the browser claims are not trusted. SVG and HTML are refused because they can carry scripts. */
function kind(b: Uint8Array): { ext: string; type: string; image: boolean } | null {
  if (starts(b, 0x89, 0x50, 0x4e, 0x47)) return { ext: 'png', type: 'image/png', image: true };
  if (starts(b, 0xff, 0xd8, 0xff)) return { ext: 'jpg', type: 'image/jpeg', image: true };
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP')
    return { ext: 'webp', type: 'image/webp', image: true };
  if (ascii(b, 0, 5) === '%PDF-') return { ext: 'pdf', type: 'application/pdf', image: false };
  if (starts(b, 0x50, 0x4b, 3, 4) && new TextDecoder('latin1').decode(b).includes('word/document.xml'))
    return {
      ext: 'docx',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      image: false,
    };
  return null;
}
export async function upload(r: Request, env: Env): Promise<StoredFile> {
  if (Number(r.headers.get('content-length') ?? 0) > LIMITS.document)
    throw new Refusal(413, 'This file is too large. Documents can be up to 10 MB and images up to 5 MB.');
  const data = await r.arrayBuffer();
  const b = new Uint8Array(data);
  const k = kind(b);
  if (!b.length) throw new Refusal(400, 'This file is empty.');
  if (!k)
    throw new Refusal(
      415,
      'This type of file is not accepted. Use PNG, JPG or WebP for images, and PDF or DOCX for documents.',
    );
  if (b.length > (k.image ? LIMITS.image : LIMITS.document))
    throw new Refusal(
      413,
      `This file is too large. The limit is ${k.image ? '5 MB for images' : '10 MB for documents'}.`,
    );
  let name = 'file';
  try {
    name =
      decodeURIComponent(r.headers.get('x-filename') ?? 'file')
        .replace(/[\u0000-\u001f\u007f/\\]/g, '')
        .slice(0, 120) || 'file';
  } catch {
    /* keep the default */
  }
  const slug =
    name
      .replace(/\.[^.]*$/, '')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'file';
  const id = `${[...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, '0')).join('')}-${slug}.${k.ext}`;
  await env.FILES.put(id, data);
  const f: StoredFile = { id, name, type: k.type, size: b.length, at: Date.now(), blob: null };
  await env.DB.prepare('INSERT INTO files (id, name, type, size, at) VALUES (?, ?, ?, ?, ?)')
    .bind(f.id, f.name, f.type, f.size, f.at)
    .run();
  return f;
}
export const allFiles = async (env: Env) =>
  (
    await env.DB.prepare(
      'SELECT id, name, type, size, at, blob FROM files ORDER BY at DESC',
    ).all<StoredFile>()
  ).results;
/** Reached only after the session check, so private files have no public address. */
export async function serve(id: string, env: Env): Promise<Response> {
  const f = await env.DB.prepare('SELECT id, name, type FROM files WHERE id = ?')
    .bind(id)
    .first<StoredFile>();
  const body = f && (await env.FILES.get(id, 'stream'));
  if (!f || !body) throw new Refusal(404, 'This file no longer exists.');
  const inline = f.type.startsWith('image/') || f.type === 'application/pdf';
  return new Response(body, {
    headers: {
      'content-type': f.type,
      'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${f.id}"`,
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
export function base64(b: Uint8Array): string {
  const native = (b as Uint8Array & { toBase64?: () => string }).toBase64;
  if (native) return native.call(b);
  let s = '';
  for (let i = 0; i < b.length; i += 0x7ffe) s += btoa(String.fromCharCode(...b.subarray(i, i + 0x7ffe)));
  return s; // 0x7ffe divides by 3, so the pieces join cleanly
}

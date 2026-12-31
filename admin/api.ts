import type { Content } from '../cms/schema';

export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  at: number;
}
export interface Deployment {
  state: 'none' | 'live' | 'pending' | 'failed' | 'unknown';
  at?: number;
  sha?: string;
  detail?: string;
}
export interface Saved {
  version: number;
  at: number;
}
export interface State {
  user: string;
  csrf: string;
  expires: number;
  draft: Content;
  saved: Saved | null;
  published: Content;
  publishedAt: number | null;
  files: StoredFile[];
  deployment: Deployment;
  repo: string;
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public data?: unknown,
  ) {
    super(message);
  }
}

let csrf = '';
export const setCsrf = (t: string) => {
  csrf = t;
};
let onSignedOut = () => {};
export const whenSignedOut = (f: () => void) => {
  onSignedOut = f;
};

export async function api<T>(
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  const raw = body instanceof Blob;
  let r: Response;
  try {
    r = await fetch(`/api/${path}`, {
      method,
      headers: {
        'x-csrf': csrf,
        ...(body && !raw ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: raw ? body : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again. Nothing on this page was lost.', 0);
  }
  const data = await r.json().catch(() => ({ error: `The server answered with code ${r.status}.` }));
  if (r.status === 401) onSignedOut();
  if (!r.ok) throw new ApiError(data.error, r.status, data.code, data.data);
  return data as T;
}
/** Where the dashboard finds a file: uploads through the private address, shipped images from the site. */
export const fileUrl = (f: string) => (f.startsWith('uploads/') ? `/api/files/${f.slice(8)}` : `/${f}`);
export const isImage = (f: string) => /\.(png|jpg|webp)$/.test(f);
export const size = (n: number) =>
  n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
export const when = (t: number) =>
  new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Redraws photos at a sensible size before upload. This also removes hidden data such as the place a photo was taken. */
async function slim(file: File): Promise<Blob> {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) return file;
  const k = Math.min(1, 2000 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const out = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/webp', 0.88));
  return out?.type === 'image/webp'
    ? out
    : new Promise((done) => c.toBlob((b) => done(b ?? file), 'image/png'));
}
export async function upload(file: File): Promise<StoredFile> {
  const image = /^image\/(png|jpeg|webp)$/.test(file.type);
  if (!image && !/\.(pdf|docx)$/i.test(file.name))
    throw new ApiError(
      'This type of file is not accepted. Use PNG, JPG or WebP for images, and PDF or DOCX for documents.',
      415,
    );
  if (file.size > (image ? 25 : 10) * 1048576)
    throw new ApiError('This file is too large. Documents can be up to 10 MB.', 413);
  return api<StoredFile>('POST', 'files', image ? await slim(file) : new Blob([file]), {
    'x-filename': encodeURIComponent(file.name),
    'content-type': 'application/octet-stream',
  });
}

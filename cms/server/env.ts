/// <reference types="@cloudflare/workers-types" />
/** Everything the server needs. Set these in Cloudflare Pages → Settings. See docs/SETUP.md. */
export interface Env {
  /** Cloudflare D1 database: sessions, drafts, publish history. */
  DB: D1Database;
  /** Cloudflare KV storage: uploaded files. Private; only signed-in requests can read it. */
  FILES: KVNamespace;
  /** The built website. */
  ASSETS: Fetcher;
  /** Exact public address, e.g. https://www.example.com. The dashboard answers on no other address. */
  SITE_URL: string;
  GITHUB_CLIENT_ID: string;
  /** secret */ GITHUB_CLIENT_SECRET: string;
  /** The numeric id of the only GitHub account that may sign in. */
  ADMIN_GITHUB_ID: string;
  /** secret: a fine-grained token that can write to one repository only */ GITHUB_TOKEN: string;
  /** owner/name */ GITHUB_REPO: string;
  GITHUB_BRANCH?: string;
  /** Optional, for exact deployment errors. */ CF_ACCOUNT_ID?: string;
  CF_PAGES_PROJECT?: string;
  /** secret */ CF_API_TOKEN?: string;
  /** For automated tests only: a stand-in for GitHub and Cloudflare on this computer. Ignored unless SITE_URL is localhost. */ TEST_GITHUB?: string;
}
export const missing = (e: Env) =>
  (
    [
      'DB',
      'FILES',
      'SITE_URL',
      'GITHUB_CLIENT_ID',
      'GITHUB_CLIENT_SECRET',
      'ADMIN_GITHUB_ID',
      'GITHUB_TOKEN',
      'GITHUB_REPO',
    ] as const
  ).filter((k) => !e[k]);
const test = (e: Env) =>
  e.TEST_GITHUB && new URL(e.SITE_URL).hostname === 'localhost' ? e.TEST_GITHUB : null;
export const hosts = (e: Env) => ({
  web: test(e) ?? 'https://github.com',
  api: test(e) ?? 'https://api.github.com',
  cloudflare: test(e) ?? 'https://api.cloudflare.com/client/v4',
});

/** A refusal with a message that is safe to show. */
export class Refusal extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
    public data?: unknown,
  ) {
    super(message);
  }
}
export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      ...headers,
    },
  });

const TABLES = [
  'CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, csrf TEXT NOT NULL, login TEXT NOT NULL, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS attempts (who TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS draft (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL, json TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS saves (id INTEGER PRIMARY KEY AUTOINCREMENT, json TEXT NOT NULL, at INTEGER NOT NULL, note TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS publishes (id INTEGER PRIMARY KEY AUTOINCREMENT, sha TEXT NOT NULL, print TEXT NOT NULL, json TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER NOT NULL, blob TEXT)',
];
/** Makes the tables the first time someone signs in, so there is no separate database step. */
export const prepare = (db: D1Database) => db.batch(TABLES.map((t) => db.prepare(t)));

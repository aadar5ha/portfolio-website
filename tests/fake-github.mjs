/* A small stand-in for GitHub and Cloudflare, for tests on this computer only. It keeps real blobs, trees and commits in memory. */
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const sha = (s) => createHash('sha1').update(s).digest('hex');
export function fakeGithub(port) {
  const blobs = new Map();
  const trees = new Map();
  const commits = new Map();
  const codes = new Map();
  const log = [];
  const blob = (buf) => {
    const h = sha(buf);
    blobs.set(h, buf);
    return h;
  };
  const g = {
    userId: 4242,
    status: 200,
    stage: null,
    log,
    blobs,
    refs: {},
    seenTokens: new Set(),
    file: (p) => {
      const t = trees.get(commits.get(g.refs.main).tree);
      return t[p] ? blobs.get(t[p]) : null;
    },
    paths: () => Object.keys(trees.get(commits.get(g.refs.main).tree)),
    commit: (files) => {
      const parent = g.refs.main;
      const t = { ...(parent ? trees.get(commits.get(parent).tree) : {}) };
      for (const [p, v] of Object.entries(files)) t[p] = blob(Buffer.from(v));
      const th = sha(JSON.stringify(t));
      trees.set(th, t);
      const c = { tree: th, parents: parent ? [parent] : [] };
      const ch = sha(JSON.stringify(c) + Math.random());
      commits.set(ch, c);
      g.refs.main = ch;
      return ch;
    },
    commits,
  };
  g.commit({
    'content/site.json': readFileSync(new URL('./sample-content.json', import.meta.url)),
    'README.md': 'x',
  });
  const server = createServer(async (q, s) => {
    const chunks = [];
    for await (const c of q) chunks.push(c);
    const url = new URL(q.url, 'http://x');
    const text = Buffer.concat(chunks).toString();
    const body = text ? JSON.parse(text) : null;
    const p = url.pathname;
    const send = (d, c = 200) => {
      s.writeHead(c, { 'content-type': 'application/json' });
      s.end(JSON.stringify(d));
    };
    log.push(`${q.method} ${p}`);
    if (p === '/login/oauth/authorize') {
      const code = sha(String(Math.random()));
      codes.set(code, url.searchParams.get('code_challenge'));
      s.writeHead(302, {
        location: `${url.searchParams.get('redirect_uri')}?code=${code}&state=${url.searchParams.get('state')}`,
      });
      return s.end();
    }
    if (p === '/login/oauth/access_token') {
      const c = codes.get(body.code);
      codes.delete(body.code);
      return c &&
        c === createHash('sha256').update(body.code_verifier).digest('base64url') &&
        body.client_secret === 'test-secret'
        ? send({ access_token: 'user-token' })
        : send({ error: 'bad' });
    }
    if (p === '/user') return send({ id: g.userId, login: 'tester' });
    if (p.startsWith('/accounts/'))
      return send({
        result: g.stage
          ? [{ latest_stage: g.stage, deployment_trigger: { metadata: { commit_hash: g.refs.main } } }]
          : [],
      });
    g.seenTokens.add(q.headers.authorization);
    if (g.status !== 200) return send({ message: 'no' }, g.status);
    const r = p.replace('/repos/me/site', '');
    if (r === '/git/ref/heads/main') return send({ object: { sha: g.refs.main } });
    if (r === '/contents/content/site.json') {
      const f = trees.get(commits.get(url.searchParams.get('ref')).tree)['content/site.json'];
      return f ? send({ content: blobs.get(f).toString('base64') }) : send({}, 404);
    }
    if (r === '/contents/public/uploads') {
      const l = Object.keys(trees.get(commits.get(url.searchParams.get('ref')).tree))
        .filter((x) => x.startsWith('public/uploads/'))
        .map((x) => ({ name: x.slice(15), type: 'file' }));
      return l.length ? send(l) : send({}, 404);
    }
    if (r === '/git/blobs') return send({ sha: blob(Buffer.from(body.content, 'base64')) }, 201);
    if (r === '/git/trees') {
      const t = { ...trees.get(body.base_tree) };
      for (const e of body.tree) {
        if (e.sha === null) delete t[e.path];
        else t[e.path] = e.content !== undefined ? blob(Buffer.from(e.content)) : e.sha;
      }
      const h = sha(JSON.stringify(t));
      trees.set(h, t);
      return send({ sha: h }, 201);
    }
    if (/^\/git\/commits\/\w+$/.test(r)) return send({ tree: { sha: commits.get(r.split('/')[3]).tree } });
    if (r === '/git/commits') {
      const h = sha(text + Math.random());
      commits.set(h, { tree: body.tree, parents: body.parents, message: body.message });
      return send({ sha: h }, 201);
    }
    if (r === '/git/refs/heads/main' && q.method === 'PATCH') {
      if (commits.get(body.sha).parents[0] !== g.refs.main) return send({}, 422);
      g.refs.main = body.sha;
      return send({});
    }
    return send({ message: 'unknown' }, 404);
  }).listen(port);
  g.close = () => server.close();
  return g;
}

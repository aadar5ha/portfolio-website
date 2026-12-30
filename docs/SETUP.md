# Setting it up, once

About an hour the first time. You need your GitHub account and a free Cloudflare account. You never paste a key into the code.

**Before you start:** the website currently runs on GitHub Pages. It stays online until step 6, so you can stop at any point without breaking anything.

## 1. The code is on GitHub

It is in `aadar5ha/portfolio-website`, on the branch **`site`**. The branch `main` still holds the old "Working on it." page, which GitHub Pages keeps showing until step 6. Leave `main` alone.

## 2. Create the Cloudflare Pages project

Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → choose the repository.

| Setting | Value |
| --- | --- |
| Production branch | `site` |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |

Then **Save and Deploy**. You get an address like `https://portfolio-website.pages.dev`. The map should work there. Then, in the project's **Settings → Builds**, set preview branches to **None**, so Cloudflare does not try to build `main`. `/admin/` says it is not set up yet, which is right.

## 3. Create the database and the file storage

Both have free plans.

1. **Storage & databases → D1** → Create a database called `portfolio`.
2. **Storage & databases → KV** → Create a namespace called `portfolio-files`.
3. Your Pages project → **Settings → Bindings** → add, for **Production** only:
   - D1 database, variable name `DB`, database `portfolio`
   - KV namespace, variable name `FILES`, namespace `portfolio-files`

The tables are made by themselves the first time you sign in.

## 4. Create the two GitHub keys

**A. For signing in** (it can only see who you are). GitHub → Settings → Developer settings → **OAuth Apps** → New.

- Homepage URL: `https://www.aadarsha-neupane.com.np`
- Authorization callback URL: `https://www.aadarsha-neupane.com.np/api/auth/callback`

Copy the client ID, then generate a client secret.

**B. For publishing** (it can write to one repository). GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate.

- Repository access: **Only select repositories** → `portfolio-website`
- Permissions → Repository → **Contents: Read and write**. Nothing else.
- Expiration: choose a date and put a reminder in your calendar. When it expires, publishing stops, and the website and your drafts stay as they are.

**Your account number:** open `https://api.github.com/users/aadar5ha` and copy the number after `"id"`. A number is used because a user name can be changed and then taken by someone else.

Turn on two-factor sign-in for your GitHub account: it now protects your website too.

## 5. Give the settings to Cloudflare

Pages project → **Settings → Variables and Secrets**, for **Production** only. Choose the type **Secret** where the table says so.

| Name | Type | Value |
| --- | --- | --- |
| `SITE_URL` | Text | `https://www.aadarsha-neupane.com.np` |
| `GITHUB_CLIENT_ID` | Text | from 4A |
| `GITHUB_CLIENT_SECRET` | **Secret** | from 4A |
| `ADMIN_GITHUB_ID` | Text | your account number |
| `GITHUB_TOKEN` | **Secret** | from 4B |
| `GITHUB_REPO` | Text | `aadar5ha/portfolio-website` |
| `GITHUB_BRANCH` | Text | `site` |

Optional, so the dashboard can say exactly why a deployment failed. Without these it still knows when your content is live.

| Name | Type | Value |
| --- | --- | --- |
| `CF_ACCOUNT_ID` | Text | on the Workers & Pages overview |
| `CF_PAGES_PROJECT` | Text | the project's name |
| `CF_API_TOKEN` | **Secret** | My Profile → API Tokens → custom token with **Cloudflare Pages: Read** only |

Settings only reach new deployments: **Deployments** → newest → **Retry deployment**.

Never add `TEST_GITHUB`. It is for the tests on your own computer.

## 6. Move the domain

1. Pages project → **Custom domains** → add `www.aadarsha-neupane.com.np`, and follow what Cloudflare shows. If your domain's DNS is not at Cloudflare, that means changing the `www` CNAME record to your `.pages.dev` address where the domain is managed.
2. Add `aadarsha-neupane.com.np` too. The address without `www` needs the DNS to be at Cloudflare. Then add a redirect rule from it to `www`.
3. When `www` shows the map: GitHub repository → Settings → Pages → remove the custom domain and turn Pages off.

## 7. Sign in

Open `https://www.aadarsha-neupane.com.np/admin/` → **Sign in with GitHub**. Try it from another GitHub account or a private window too: it must be refused.

Then change something small, save, preview and publish it. Wait for **Published and live**.

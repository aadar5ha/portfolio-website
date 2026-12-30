# Setting it up

Do this once. It takes about an hour, with a GitHub account and a free Cloudflare account. Keys go into Cloudflare only: never into the code, a chat or a screenshot.

**This website's own setup is finished up to step 6.** Step 7 is the last bit of tidying.

Menu names change now and then. If one looks different, look for the closest match.

## 1. The branches

| Branch | What it is |
| --- | --- |
| `site` | The website. Every push goes live. The dashboard publishes here. |
| `main` | The old placeholder page. Keep it until step 7 is done. |

## 2. Cloudflare Pages project

Cloudflare's **Create application** menu makes a Worker, which is the wrong kind. Open the Pages setup directly instead:

`https://dash.cloudflare.com/?to=/:account/pages/new/provider/github`

Give Cloudflare access to this repository only, then use:

| Setting | Value |
| --- | --- |
| Production branch | `site` |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |

A **Build output directory** box means you are in the right place. A **Deploy command** box means you are not.

## 3. Database and file storage

Create the two stores first, then connect them.

1. **Storage & databases → D1** → create `portfolio`. Add no tables; the first sign-in makes them.
2. **Storage & databases → KV** → create `portfolio-files`.
3. Your Pages project → **Settings → Bindings**, for **Production**:

| Type | Variable name | Value |
| --- | --- | --- |
| D1 database | `DB` | `portfolio` |
| KV namespace | `FILES` | `portfolio-files` |

The **variable name** must be exactly `DB` and `FILES`. It is not the name of the store.

## 4. Two GitHub keys

GitHub shows each secret once, so paste it into Cloudflare (step 5) straight away.

**A. For signing in:** [new OAuth app](https://github.com/settings/applications/new)

| Field | Value |
| --- | --- |
| Homepage URL | `https://www.aadarsha-neupane.com.np` |
| Redirect URI (once called "Authorization callback URL") | `https://www.aadarsha-neupane.com.np/api/auth/callback` |
| Allow wildcard matching, Enable Device Flow | off |

Register it, copy the **Client ID**, then generate a **client secret**.

**B. For publishing:** [new fine-grained token](https://github.com/settings/personal-access-tokens/new)

- Repository access: **Only select repositories** → this one
- Repository permissions: **Contents: Read and write**, nothing else
- Expiration: pick a date and set a reminder. When it expires, publishing stops. The website and your drafts stay.

Turn on two-factor sign-in for GitHub. That account now protects your website too.

## 5. Settings

Pages project → **Settings → Variables and Secrets**, for **Production**:

| Name | Type | Value |
| --- | --- | --- |
| `SITE_URL` | Text | `https://www.aadarsha-neupane.com.np` |
| `ADMIN_GITHUB_ID` | Text | the number after `"id"` at `https://api.github.com/users/aadar5ha` |
| `GITHUB_REPO` | Text | `aadar5ha/portfolio-website` |
| `GITHUB_BRANCH` | Text | `site` |
| `GITHUB_CLIENT_ID` | Text | from 4A |
| `GITHUB_CLIENT_SECRET` | **Secret** | from 4A |
| `GITHUB_TOKEN` | **Secret** | from 4B |

Then **Deployments → ⋯ → Retry deployment**. Settings only reach new deployments, so do this after every change here.

<details>
<summary>Optional: let the dashboard say why a deployment failed</summary>

| Name | Type | Value |
| --- | --- | --- |
| `CF_ACCOUNT_ID` | Text | on the Workers & Pages overview |
| `CF_PAGES_PROJECT` | Text | the project's name |
| `CF_API_TOKEN` | **Secret** | a custom API token with **Cloudflare Pages: Read** only |

Without these the dashboard still knows when your content is live.
</details>

Never add `TEST_GITHUB`. It is for the automatic tests.

## 6. Domain and first sign-in

1. Pages project → **Custom domains → Set up a custom domain** → `www.aadarsha-neupane.com.np`. Accept the DNS record and wait for **Active**.
2. Open `/admin/` on that address and sign in with GitHub.
3. Change something small, save, preview and publish. Wait for **Published and live**.
4. Open `/admin/` in a private window. It must ask you to sign in.

## 7. Retire the old GitHub Pages site

The address without `www` still goes through GitHub Pages, which sends visitors on to `www`. It works, so there is no hurry. To let Cloudflare do it, keep this order:

1. Cloudflare → your domain → **Rules → Redirect Rules** → create one:
   - When the **hostname** equals `aadarsha-neupane.com.np`
   - Dynamic redirect to `concat("https://www.aadarsha-neupane.com.np", http.request.uri.path)`, status **301**, keep the query string
2. **DNS → Records**: delete the four `A` records that start with `185.199`, then add one `A` record: name `@`, address `192.0.2.1`, **Proxied** (orange cloud). That address goes nowhere on purpose; the rule answers first.
3. Open `https://aadarsha-neupane.com.np`. It must land on the `www` address.
4. Only then: GitHub repository → **Settings → Pages** → remove the custom domain and unpublish the site. After that, `main` can be deleted.

Do not touch the `www` record.

## When something does not work

| What you see | What to do |
| --- | --- |
| "Not set up yet" on `/admin/` | A name is missing or misspelled in step 3 or 5, is saved under Preview, or needs a new deployment. |
| GitHub says the redirect address does not match | The Redirect URI in 4A must be exactly as shown. |
| Sign-in fails right after GitHub | Make a new client secret, save it, retry the deployment. |
| "Site can't be reached" just after adding the domain | Your internet provider remembers the time before. It clears by itself, usually within an hour. Check with [dnschecker.org](https://dnschecker.org). |
| The old page still shows | Your browser saved it. Press Ctrl + Shift + R. |
| A red ✗ called "Workers Builds" on GitHub | Left over from the wrong Cloudflare menu. The website is fine. Disconnect the repository from that Worker in Cloudflare. |
| A secret was visible in a screenshot | Make a new one, save it as type **Secret**, retry the deployment, then delete the old one on GitHub. |

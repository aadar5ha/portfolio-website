# Using the dashboard

Open `/admin/` on your website and sign in with GitHub. You stay signed in for 12 hours. **Logout** ends it; **Settings → Sign out on every device** ends it everywhere.

## How it works

1. **Edit.** Changes are only on your screen. A bar at the bottom says "Unsaved changes".
2. **Save draft.** Kept privately in your database. Visitors see nothing.
3. **Preview Website.** The real site with your draft.
4. **Publish Changes.** Shows every change and every file that will become public. After you confirm, it goes to GitHub, and Cloudflare rebuilds the website.

| The dashboard says | It means |
| --- | --- |
| Draft saved | Private. Not on the website. |
| Deployment pending | On GitHub. Cloudflare is still building. |
| Published and live | The dashboard checked the running website, and it has your content. |
| Deployment failed | Cloudflare stopped. Visitors still see the previous version. |
| Not confirmed | After 10 minutes the website still has older content. Look in Cloudflare → Deployments. |

## Each page

- **Profile:** your name, introduction, photo and so on. Empty fields never appear.
- **Education, Projects, Services, Credentials:** "New…" adds an entry. In the list you can hide, move, duplicate or delete.
- **Experience:** bug bounties and CTFs (Type → “Independent”), internships, freelance work, volunteering, or the role you are aiming for (Status → “A goal, not started”).
- **Write-ups:** write-ups, blogs, guides and notes; choose the type. `# The goal` on its own line makes a heading, `- ` a list, `1.` a numbered list, `> ` a tip, and lines between two rows of ``` show as code. `[screenshot 1]` on its own line puts your first screenshot there; that one is also the picture on the card. Write only about systems you were allowed to test.
- **Credentials:** upload the certificate as a picture and visitors see it large; a PDF gets a button. Without a file, the card shows a drawing and says "See details".
- **Drawings:** each experience entry gets a small drawing. The website picks one from the words in the title; choose another under "Drawing".
- **Skill bars:** open a skill and fill in **Level in percent** (the bar) and **Experience** (for example “1 year”). Without a percentage, the skill has no bar.
- **Skills:** change the group beside a skill to move it from learning to current.
- **Contact & Social Links:** only what you enter is published. Email addresses on websites get spam; a separate address is a good idea.
- **Map Navigation:** the names on the islands, their network roles (**TYPE**), their order, which ones show, and the welcome text. **Open to** tells visitors whether you want freelance work, internships or a junior role; it shows once you fill it in.
- **Settings:** light or dark for new visitors, footer, backup, earlier drafts, uploaded files.

**Hide or delete?** Hidden entries stay in the dashboard and never reach GitHub. Deleted ones are gone from the draft.

**Bold, lists and links** work in the larger text boxes: `**bold**`, `*italic*`, `- item`, `[text](https://…)`.

## Files

Images: PNG, JPG, WebP. They are resized and lose hidden data such as the place a photo was taken. Documents: PDF or DOCX up to 10 MB.

**Your CV:** **CV / Resume** → **Upload file** → **Save draft** → **Publish Changes**. The **CV** button then appears at the top of the website, and a link in About me. Take your address, phone number and birth date out of the file first. PDF is best.

**New CV:** the same page → **Replace**. **No CV any more:** **Remove**. Then save and publish.

Every upload is private until you publish something that uses it. **Your repository is public and keeps old versions**, so a file that was published once can still be found in its history. Do not publish anything you may need to take back, such as an ID card.

## Backup

**Settings → Download a backup** gives one file with your draft, hidden entries and all uploads. Keep it private. **Restore a backup** puts it on screen; then save and publish. GitHub also keeps every published version.

## When something goes wrong

| Problem | What to do |
| --- | --- |
| Wrong edit, not saved | **Cancel changes** |
| Wrong draft | **Settings → Earlier saves** (the last 30), or **Publish Changes → Discard draft** |
| Wrong thing published | Open an earlier save, save it, publish it |
| Website broken after publishing | Cloudflare → Pages → **Deployments** → an older one → **Rollback**. Visitors get it at once. |
| "GitHub refused the publishing key" | It expired. Make a new one (SETUP, step 4B), replace `GITHUB_TOKEN`, retry the deployment. |
| "Changed outside this dashboard" | Someone edited `content/site.json` on GitHub. Choose which version to keep. |
| Cannot sign in | Check `SITE_URL`, the callback address and `ADMIN_GITHUB_ID`. After many tries, wait 15 minutes. |
| Lost phone or laptop | Sign out on every device, then remove that device in GitHub → Settings → Sessions. |

**Light or dark?** The dashboard opens dark; the button above Logout switches it, for this browser only. What visitors see first is a separate choice: Settings, under "Light or dark website".

## Without the dashboard

The website does not need it. Everything visitors see is in `content/site.json`. Edit that file on GitHub, commit, and Cloudflare rebuilds the site. The build checks the file first, and a mistake leaves the old version online. If you use the dashboard too, raise `edition` at the top of the file by one. The dashboard then merges your edit into its draft.

If Cloudflare Pages is ever unavailable: run `npm ci && npm run build` and upload the `dist` folder to any web host. The map works anywhere; only the dashboard needs Cloudflare.

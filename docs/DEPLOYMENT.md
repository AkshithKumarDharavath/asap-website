# Hosting the ASAP backup website

**Status:** First review deployment completed successfully on GitHub Pages on December 1, 2026. Public URL: [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/). This is an independent review version; ASAP/ASU adoption and institutional operating ownership have not been established.

## Recommended first setup

The first review deployment uses [https://github.com/AkshithKumarDharavath/asap-website](https://github.com/AkshithKumarDharavath/asap-website) in Akshith’s GitHub account. Keep this site labeled as a review copy and agree institutional ownership before ASAP relies on it.

Create the repository at [GitHub's new repository page](https://github.com/new), choose the intended owner and an unused project name, and return the actual repository link to the person setting up the deployment. A repository name alone does not establish write access. Do not put unrelated private records into it.

## Choose the owner before the first deployment

Use an account controlled by the person or team that will operate this version. For organizational use, record an ASAP/ASU owner and a second administrator. A student-owned development deployment can be transferred or replaced later, but it should not be the only recovery path after graduation.

Keep the existing `stemteachers.asu.edu` domain unchanged during the backup review. ASU's platform and domain requirements still apply before the backup is presented as an official service. See [PROJECT_CHARTER.md](PROJECT_CHARTER.md).

## Build the files to publish

From the project folder, use the Node version in `.nvmrc`:

```sh
npm run validate:content
npm test
npm run build
```

The standalone builder uses Node's built-in modules and requires no package download. If third-party dependencies are introduced later, commit a lockfile and use `npm ci` for reproducible dependency installation.

The upload directory is **`dist/`**, with `index.html` at its top level. Publish its contents only. Never publish the source repository, an editor's working files, credentials, private application records, or an entire handoff ZIP as the website.

## Option A: GitHub Pages with reviewed releases

GitHub Pages can serve this static output. A project repository normally uses a URL with a repository path; the build must generate matching links and assets. For a repository named `asap-website`, build with `SITE_BASE_PATH=/asap-website/`; a root-domain deployment uses `/`. Test both before enabling the example workflow.

1. Create or select the approved repository and add the source files, preserving original-author records. Record the actual owner and repository URL below.
2. In repository **Settings → Pages**, choose **GitHub Actions** as the publishing source. Repository administrators must perform this setup if the connected tooling cannot.
3. Review the prepared `.github/workflows/pages.yml`. The `deployment/` folder also retains a reference example. Confirm the branch name and `SITE_BASE_PATH` handling.
4. Run the workflow manually from **Actions**. It builds and checks the site before uploading `dist/`, then uses a separate Pages deployment job.
5. Open the URL reported by the completed deployment. Do not infer a live URL from an account name. Check the homepage, resource pages, a detail page, local assets, and an unknown URL.
6. In Pages settings, confirm HTTPS is enforced. Retain the deployment ID/commit and the last healthy standby release.

Create a local standby release with `npm run export:standby` after the accepted build. Keep its archive and separate manifest in the team's independent storage; the Pages publishing artifact is not the team's permanent backup.

Pages availability depends on repository visibility and the account plan. Public repositories are supported by GitHub Free; confirm the team's actual plan and usage before choosing private-source hosting. The public website must contain public material only. GitHub Pages does not provide a staff authentication or submission backend.

The example includes an hourly rebuild trigger for time-sensitive listings. Scheduled workflows can run late or be disabled; it is not an exact-deadline service. The content owner must check the visible build/content dates, and the technical owner must monitor missed builds. A failed build should leave the previous healthy deployment in place.

## Option B: manually upload an existing build

When an approved operator has a Cloudflare Pages account, its Direct Upload interface can accept prebuilt files without running the source build in the dashboard:

1. Build with `SITE_BASE_PATH=/` and check `dist/` locally.
2. In Cloudflare **Workers & Pages**, select the Pages creation path for **Drag and drop your files**.
3. Upload the **contents of `dist/`** so `index.html` is at the upload root, name the project, and deploy.
4. Verify the actual assigned URL and local assets. Upload a complete new release for subsequent changes.

Cloudflare currently directs new static-site projects toward Workers Static Assets, while its Pages Direct Upload route remains documented. A Pages Direct Upload project cannot later be converted to Git integration; that needs a new project. Select the long-term deployment mode deliberately. Account limits and charges must be checked in the chosen account; this document promises no price or uptime level.

## Rollback and recovery

If a content change is wrong, revert its source change, rebuild, and verify the resulting release before publishing. If hosting is unavailable, use a separately retained standby archive and manifest on a separately usable, approved serving destination. Follow [RECOVERY.md](RECOVERY.md), including integrity verification. Keep the working release available while investigating a failed build.

## Deployment record — complete after verification

| Item | Verified value |
| --- | --- |
| Hosting account and primary owner | GitHub account AkshithKumarDharavath; first review deployment |
| Second administrator | Not assigned |
| Repository URL and default branch | [https://github.com/AkshithKumarDharavath/asap-website](https://github.com/AkshithKumarDharavath/asap-website), main |
| Hosted URL | [https://akshithkumardharavath.github.io/asap-website/](https://akshithkumardharavath.github.io/asap-website/) |
| Deployment commit or release ID | Initial deployed commit 5072782f96d42d0ca0f209ed637d049c0637e4e1; subsequent releases tracked in Actions |
| HTTPS and page checks | Initial deployment reported success; post-deploy HTTP/browser checks run in the publishing workflow |
| Content review and refresh owner | Not assigned |
| Alert recipient and support route | Not assigned |
| Standby location and restoration result | Initial release archive restored and its payload verified; independent team storage still to assign |

## Official references

- [GitHub Pages: custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub Pages: creating a site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
- [GitHub Pages: site types and URL structure](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [GitHub Pages: HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
- [Cloudflare Pages: Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

Checked December 1, 2026. The deployment record above establishes the first review deployment; provider instructions do not establish ASU approval or organizational adoption.

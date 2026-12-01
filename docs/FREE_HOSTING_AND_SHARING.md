# Free hosting and sharing

The current independent review site is already hosted with GitHub Pages:

https://akshithkumardharavath.github.io/asap-website/

GitHub Pages is available for public repositories on GitHub Free. The same public HTTPS address works on computers and mobile devices; visitors do not need a GitHub account. It is a responsive website, so there is no separate mobile deployment.

## A shorter free address

Cloudflare Pages can provide a project subdomain such as `asap-stemteachers.pages.dev`, if that project name is available. This is a proposed address, not a registered or deployed site. Keep the working GitHub version while setting up and checking any second host.

For an optional Cloudflare Pages deployment:

1. Sign in to Cloudflare and open Workers & Pages. Continue to Pages and import the existing GitHub repository `AkshithKumarDharavath/asap-website`.
2. Choose a project name such as `asap-stemteachers`, if available. Select `main` as the production branch and no framework preset.
3. Set build command to `npm run build` and output directory to `dist`.
4. Use Node `24.22.3` through `NODE_VERSION`, and set `SITE_BASE_PATH` to `/` for this root-domain deployment. Do not reuse the GitHub project prefix.
5. Deploy, open the resulting HTTPS address, and verify all pages, assets, the lesson filters, native opportunity accordions, and form links. The repository browser check can target the new URL with `SITE_URL` after an authorized deployment.

The current site has about 2,251 public files and no asset above 25 MiB, within the documented Pages Free limits of 20,000 files and 25 MiB per file. Cloudflare documents 500 builds per month on its Free plan. An hourly rebuild would exceed that allowance in many months; use a suitable monitored schedule or content-triggered builds on any new host. Cloudflare deployment has not been performed in this session.

## An ASU address

`stemteachers.asu.edu` belongs to ASU. A new or reassigned `asu.edu` address requires ASU approval and DNS/hosting coordination. A free hosting account cannot independently create an ASU-owned address. The ASAP team can use the existing domain after an approved migration, or request an approved ASU subdomain or short URL. Do not advertise a proposed ASU URL before approval.

## Share from a computer or phone

- Computer: open the live address, copy it from the browser address bar, and paste it into email, Slack, a newsletter, or a message.
- Phone: open the same address, use the browser share control, and choose Copy Link or the messaging app you want.
- The link can also be encoded in a QR code for presentations or printed materials. A short link or QR code points to the website; it does not provide independent hosting or recovery.

## Sources checked December 1, 2026

- GitHub Pages and custom domains: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages
- Cloudflare Pages deployment: https://developers.cloudflare.com/pages/get-started/git-integration/
- Cloudflare Pages Free limits: https://developers.cloudflare.com/pages/platform/limits/
- ASU subdomain requests: https://brandguide.asu.edu/requests/approvals/subdomain

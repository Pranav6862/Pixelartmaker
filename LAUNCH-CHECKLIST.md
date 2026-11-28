# Public launch and AdSense checklist

The Arena preview is useful for testing but is temporary. It should not be used as the canonical public website or submitted to AdSense as the permanent site. You will need a stable domain you control and a hosting account (for example, a Next.js-compatible host).

## 1. Before deployment

- [ ] Choose and register a domain; configure HTTPS.
- [ ] Put the project in a Git repository you control and deploy the `pixelforge` project root.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the exact canonical HTTPS origin (no trailing slash).
- [ ] Set `NEXT_PUBLIC_CONTACT_EMAIL` to a real, monitored address.
- [ ] Run `npm run lint` and `npm run build` on the deployment target.
- [ ] Test file upload, large-image rejection, settings, comparison, mobile layout, project save/open and every export on desktop and mobile browsers.
- [ ] Review the Privacy and Terms pages against the actual operator, jurisdiction, hosting logs, cookies, advertising and analytics.

## 2. Search visibility

- [ ] Verify the domain in Google Search Console and submit `https://YOUR-DOMAIN/sitemap.xml`.
- [ ] Confirm `https://YOUR-DOMAIN/robots.txt` allows crawling and references the correct sitemap.
- [ ] Check canonical URL, page titles, descriptions, mobile usability, page speed and broken links after deployment.
- [ ] Keep the useful guides accurate and original; add genuinely helpful tutorials or examples as the tool evolves rather than publishing thin keyword pages.
- [ ] Share the tool in relevant creator/game-dev communities without spam or artificial traffic schemes.
- [ ] Add analytics only if needed, disclose it accurately, and respect consent requirements.

## 3. AdSense

- [ ] Apply using the stable, publicly accessible domain and the real site operator’s account.
- [ ] Make sure the site has useful original content, clear navigation, working contact details, accurate privacy disclosures and no broken or placeholder pages.
- [ ] AdSense approval is Google's decision; a polished site cannot guarantee approval or revenue. Do not buy traffic, click your own ads or encourage users to click ads.
- [ ] If approved, add the real client and ad-slot IDs to the environment. Keep ads disabled while consent is not ready.
- [ ] For EEA/UK/Switzerland or any other region where required, integrate an appropriate Google-certified consent management platform and verify the actual ad consent flow before setting `NEXT_PUBLIC_ADSENSE_CONSENT_READY=true`.
- [ ] Verify the generated `/ads.txt` record and the publisher ID with the value supplied by Google. Never publish the example IDs.
- [ ] Keep ads clearly labelled and away from editor controls/download actions to reduce accidental clicks and protect the creative workflow.

## 4. What is not done automatically

This code workspace does not register a domain, create a hosting account, deploy to a public production domain, verify Google Search Console, apply for AdSense, provide publisher credentials, or guarantee ranking, traffic, approval or revenue. Those actions require the site owner’s accounts and real business/contact information.

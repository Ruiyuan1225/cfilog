# CFI Student Log

A private, offline-first web app for logging student lessons and endorsements. All data stays in the browser on the device (IndexedDB). There is no server and no account.

## Deploy on GitHub Pages (free)
1. Create a new GitHub repository (public is fine: the repo contains only this code, never student data).
2. Upload everything in this folder to the repository root (index.html must be at the top level).
3. Settings > Pages > Build and deployment > Deploy from a branch > main, folder / (root) > Save.
4. After a minute the site is at https://YOUR-NAME.github.io/REPO-NAME/
5. On the iPhone open that address in Safari > Share > Add to Home Screen. From then on open the app only from the Home Screen icon (Safari and the Home Screen app keep separate data).

## Updating
Change the files, upload them again, and bump `CACHE` in sw.js (for example cfi-log-v2) so phones fetch the new version.

## Editing the endorsement list and areas
data.js holds the endorsement catalog (names, FAR tags, validity rules, `verify` flags) and the areas of operation per rating. Edit it, bump `CACHE`, upload.

## Tests
`node tests/test_lib.js` checks the date, countdown, alert and CSV logic. `tests/smoke.js` needs `npm install jsdom fake-indexeddb` and runs the main flows headless.

## Backup
Backup and data > Export backup > Save to Files > iCloud Drive. Do this at least monthly. Restore from the same screen.

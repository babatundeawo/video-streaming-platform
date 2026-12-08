# Changing the look and words

- **Colours and spacing:** the lists at the top of `src/styles.css` (dark first, then light).
- **Name:** search the repository for `Afterglow` (mainly `index.html`, `vite.config.js`, `src/components/Layout.jsx`, `src/pages/Info.jsx`).
- **Home page welcome words:** `Welcome` in `src/pages/Home.jsx`.
- **Categories:** change the list in both `src/lib/video.js` and `firestore.rules`, then publish the rules again in Firebase. The two must match.
- **Fonts:** the imports in `src/main.jsx` and `--display` / `--body` in `src/styles.css`.
- **Icons:** replace the files in `public/icons`, `public/favicon.ico` and `public/og.png`, keeping the same names and sizes (192, 512, maskable 512, Apple 180, social image 1200 by 630).
- **Screenshots shown when installing:** `public/screenshots/wide.jpg` (1280×720) and `narrow.jpg` (390×844).

After any change, commit and push as described in [DEPLOYMENT.md](DEPLOYMENT.md).

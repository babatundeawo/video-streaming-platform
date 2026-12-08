<div align="center">
  <img src="public/icons/icon.svg" alt="" width="96" height="96">
  <h1>Afterglow</h1>
  <p>Upload, watch and share videos, with the picture's own colours lighting the page.</p>

  [![Deploy](https://github.com/babatundeawo/video-streaming-platform/actions/workflows/deploy.yml/badge.svg)](https://github.com/babatundeawo/video-streaming-platform/actions/workflows/deploy.yml)
  [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

  [Live site](https://babatundeawo.github.io/video-streaming-platform/) · [Docs](docs/DEPLOYMENT.md) · [Report an issue](https://github.com/babatundeawo/video-streaming-platform/issues)
</div>

![The Afterglow home page showing a featured video above a grid of uploads](docs/assets/home.jpg)

## About

Afterglow is an installable video sharing app. It runs as a static site on GitHub Pages, uses Firebase for accounts and data, and Cloudinary for video files. Without those services configured it runs in preview mode, where everything stays on the visitor's device.

## Features

- Accounts with email or Google sign-in, email verification and password reset
- Uploads with format and size checks, progress, automatic thumbnails and optional subtitles
- A player with ambient light, playback speed, quality choice, keyboard shortcuts and resume
- Likes, comments (add, edit, delete), subscriptions and a new-uploads count
- Search by title, creator or category, with voice search where the browser supports it
- Trending, latest, categories, recommendations and infinite scrolling
- Watch history, watch later and playlists
- Creator studio with totals, per-video numbers, editing and CSV export
- Reporting and admin removal
- Light and dark themes, installable, loads offline

## How to use it

Open the live site, sign in, press **Upload**, and share the watch page link. On a phone, use **Install** (Android) or **Share, then Add to Home Screen** (iPhone).

## Tech stack

React, Vite, Firebase Authentication, Cloud Firestore, Cloudinary, Workbox (through vite-plugin-pwa) and GitHub Actions.

## Project structure

```text
src/
  pages/         one file per screen
  components/    player, cards, comments and other shared parts
  data/          the live backend and the on-device preview backend
  lib/           ranking, validation, addresses and routing
public/          icons and static files
tests/           unit tests and database rule tests
firestore.rules  who may read and write what
docs/            guides for the site owner
```

## Contributing

Issues and pull requests are welcome. With Node 24: `npm ci`, then `npm run dev`. Run `npm run lint` and `npm test` before opening a pull request.

## Security

See [SECURITY.md](SECURITY.md).

## License and credits

[MIT](LICENSE). Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Figtree](https://github.com/erikdkennedy/figtree), both under the SIL Open Font License. Icons and artwork are original to this project.

// Stops the build with a readable message if the online services are only half set up.
const KEYS = [
  'VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID',
  'VITE_CLOUDINARY_CLOUD_NAME', 'VITE_CLOUDINARY_UPLOAD_PRESET',
]
const missing = KEYS.filter((k) => !process.env[k])

if (missing.length === KEYS.length) {
  console.log('::notice::No secrets set, so the site is built in PREVIEW mode (videos stay on each visitor’s device). See docs/FIREBASE_SETUP.md.')
} else if (missing.length) {
  console.error(`::error::Setup is incomplete. Add these repository secrets (Settings > Secrets and variables > Actions): ${missing.join(', ')}`)
  process.exit(1)
} else {
  console.log('All secrets present: building the LIVE site.')
}

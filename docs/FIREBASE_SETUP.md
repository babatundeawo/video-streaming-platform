# Connecting accounts and video storage

Until you do this the site runs in **preview mode**: it works, but each visitor only sees videos on their own device. After this, everyone shares the same videos.

- **Firebase** (Google) keeps accounts, titles, comments and likes. Free "Spark" plan, no card.
- **Cloudinary** keeps the video files. Free plan, no card. Firebase's own file storage now needs a paid plan, so it is not used.

Do not choose any "upgrade" button in either service.

## 1. Create the Firebase project

1. Go to https://console.firebase.google.com and click **Create a project** (or **Add project**).
2. Name it `afterglow`. Turn Google Analytics **off**. Click **Create project**. You should land on the project overview.
3. Click the **</>** (Web) icon, or **Add app > Web**. Nickname `afterglow-web`. Leave Firebase Hosting unticked. Click **Register app**.
4. A block of code appears with `apiKey`, `authDomain`, `projectId` and `appId`. Keep this tab open.

## 2. Create the Cloudinary upload preset

1. Sign up free at https://cloudinary.com and open the console.
2. Note your **Cloud name** (shown on the dashboard or under **Settings > API Keys**).
3. Open **Settings > Upload > Upload presets > Add upload preset**.
4. Set **Signing mode** to **Unsigned**.
5. Set the preset name to something hard to guess, for example `afterglow_` followed by random letters.
6. Set **Asset folder** to `afterglow`.
7. In the preset's allowed formats field enter `mp4,mov,avi,webm`. If the preset offers a maximum file size, set 100 MB.
8. Click **Save**. The preset appears in the list marked Unsigned.

## 3. Turn on sign-in

1. In Firebase open **Authentication** (under **Build** or **Security**) and click **Get started**.
2. On **Sign-in method** enable **Email/Password** and save.
3. Add **Google**, choose your support email and save.
4. Open **Settings > Authorized domains > Add domain**, enter `babatundeawo.github.io` and click **Add**.

## 4. Create the database and paste the rules

1. Open **Firestore Database** and click **Create database**.
2. Choose the **Standard** edition if asked, a location near your users (a `europe-west` location suits Nigeria), and **production mode**. This cannot be changed later.
3. Open the **Rules** tab. Delete everything there.
4. Open [`firestore.rules`](../firestore.rules) on github.com, click the **Copy raw file** icon, paste into Firebase and click **Publish**. You should see "Rules published".

No indexes need to be created.

## 5. Give GitHub the settings

On github.com open the repository, then **Settings > Secrets and variables > Actions > New repository secret**. Add all six, one at a time. Paste only the value, without quotes or commas.

| Secret name | Where the value comes from |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` from step 1 |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloud name from step 2 |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Preset name from step 2 |

Secrets keep these values out of the source files. They are still visible inside the published site, which is normal: they identify your project, and the database rules are what protect your data.

Then open **Actions > Deploy > Run workflow**. When it is green, reload the site. The "Preview mode" line should be gone.

## 6. Make yourself the admin

1. Register on your live site and open the verification email.
2. In Firebase open **Authentication > Users** and copy your **User UID**.
3. Open **Firestore Database > Data > Start collection**. Collection ID `admins`. Document ID: paste your UID. Add one field `role`, type string, value `owner`. Click **Save**.
4. Reload the site. **Studio** now shows a **Reports (admin)** section.

## Test it

Register with a second email on another phone or a private window. Upload a short clip with the first account, then like, comment and subscribe with the second.

## Free limits

- **Firestore:** about 50,000 reads and 20,000 writes a day and 1 GB stored. Browsing the home page reads up to 24 videos each time, searching further reads more. When a limit is hit the site shows a message until the next day. No charge.
- **Cloudinary:** a monthly allowance of "credits" shared between storage, delivery and conversion. Video uses it quickly. Check the usage meter on the Cloudinary dashboard weekly. Files are limited to 100 MB.
- Check the current numbers at https://firebase.google.com/pricing and https://cloudinary.com/pricing.

## Looking after it

- **Anyone who finds the preset name can upload files to your Cloudinary account**, even without signing in to your site. They cannot make those files appear on the site without a verified account. Without a paid server this cannot be fully closed. Check **Media Library** now and then; if you see strangers' files, delete the preset, make a new one, update the secret and run **Deploy**.
- Deleting a video on the site removes it from the site. To free the space, also delete the file in Cloudinary's **Media Library**.
- To block a person: **Authentication > Users**, the three dots, **Disable account**.
- For extra protection against bots, look at **App Check** in the Firebase Console later. Do not switch on enforcement, because the site does not send App Check tokens yet and would stop working.

## Common errors

- `auth/unauthorized-domain`: repeat step 3.4.
- "API key not valid": the `VITE_FIREBASE_API_KEY` secret is wrong. Fix it and run **Deploy**.
- `permission-denied` / "You do not have permission": publish the rules again (step 4), or verify the email.
- Popup blocked: allow pop-ups for the site.
- "Upload preset not found" or "must be whitelisted for unsigned uploads": check the preset name and that it is Unsigned.

## Never share or commit

Cloudinary **API Secret**, any Firebase **service account** file, and any password. This project needs none of them.

## Words

- **Repository:** the project folder on GitHub.
- **Secret:** a value GitHub stores privately and hands to the build.
- **Rules:** the database's own list of who may do what.

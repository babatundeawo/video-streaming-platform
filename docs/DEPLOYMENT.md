# Publishing and updating the site

Every push to the `main` branch starts the **Deploy** workflow (an automatic job on GitHub). It tests, builds and publishes the site.

Live address: https://babatundeawo.github.io/video-streaming-platform/

## First-time switch on

1. Open the repository on github.com and click **Settings**.
2. In the left menu click **Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**. You should see a short confirmation.
4. Click the **Actions** tab, click **Deploy** on the left, click **Run workflow**, then the green **Run workflow** button.
5. Wait about 3 to 5 minutes. A green tick means published. A red cross means it stopped: click it, click the job with the cross, and read the red lines.

If **Pages** says you must upgrade, the repository is private. Go to **Settings > General**, scroll to **Danger Zone**, **Change visibility**, **Public**.

## Turn on the free safety checks

**Settings > Advanced Security** (called **Code security** on some accounts): enable **Dependabot alerts**, **Secret scanning** and **Push protection**.

## Change something from the website

1. Open the file on github.com and click the pencil icon.
2. Make the edit, click **Commit changes**, then **Commit changes** again.
3. Watch the **Actions** tab.

## Change something with GitHub Desktop

1. First time only: **File > Clone repository**, choose `video-streaming-platform`, **Clone**.
2. Click **Fetch origin**, then **Pull origin** if offered.
3. Edit files in the folder.
4. In GitHub Desktop type a summary and click **Commit to main**.
5. Click **Push origin**.

## Undo a bad change

In GitHub Desktop open the **History** tab, right-click the bad commit, choose **Revert changes in commit**, then **Push origin**.

If the change came through a pull request, open that pull request on github.com and click **Revert**, then merge the new pull request it creates.

## Own web address (custom domain)

1. At your domain provider add a **CNAME** record: name `www` (or your chosen subdomain), value `babatundeawo.github.io`.
2. In **Settings > Pages**, type the full domain under **Custom domain** and click **Save**.
3. When the check passes, tick **Enforce HTTPS**.
4. Add the domain in Firebase under **Authentication > Settings > Authorized domains**.
5. In `public/404.html` change `/video-streaming-platform/` to `/`.
6. Run the **Deploy** workflow again.

## Common problems

| What you see | Why | Fix |
| --- | --- | --- |
| 404 at the live address | Pages not switched on, or no successful run yet | Follow "First-time switch on" |
| Red cross at "configure-pages" | Pages source is not GitHub Actions | Set it, then **Re-run all jobs** |
| Red cross: "Setup is incomplete" | Some secrets are missing | Add the names listed in the message |
| Red cross at "Test database rules" | `firestore.rules` was changed and no longer passes | Revert that change |
| Site still says "Preview mode" | Secrets added after the last build | Run the workflow again |
| Old version still showing | The app is using its saved copy | Press **Refresh** on the update notice, or close and reopen |
| Google sign-in fails | Domain not authorised | See the Firebase guide |
| "Upload refused" | Cloudinary preset is wrong or signed | See step 2 of the Firebase guide |
| "Verify your email first" | The link in the email was not opened | Open it, then press **I have verified** |
| "Free daily limit has been reached" | Firebase's free daily quota is used up | Wait until the next day |

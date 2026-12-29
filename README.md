# Job Tracker

Offline-first attendance, overtime, and live salary tracker packaged for Android with Capacitor.

- **App Name:** Job Tracker
- **Android Package:** `com.fahimpro.jobtracker`
- **Web Build Base:** `/Job_Tracker/` (output to `dist/`)
- **Features:** Live shift timer & salary counter, daily attendance marking, monthly calendar & overtime log, salary breakdown & CSV/print slip export, dark/light/system mode, `localStorage` persistence, and JSON backup/restore.

## Local Commands

```bash
npm install
npm run dev           # Start local dev server
npm run build         # Build web app to dist/ with base /Job_Tracker/
npm run build:android # Build with relative paths (./) and sync Capacitor android/
```

## Save and Push to GitHub

1. Initialize Git (if not already initialized) and push to your `Job_Tracker` repository:

```bash
git init
git add .
git commit -m "Initial Job Tracker Android project"
git branch -M main
git remote add origin https://github.com/fahimprodhan2013/Job_Tracker.git
git push -u origin main
```

(Replace the remote URL with your own GitHub repository URL if different.)

## Download the APK from GitHub Actions Artifacts

Every push to `main` or manual run triggers `.github/workflows/build-apk.yml`.

1. Open your repository on GitHub and go to the **Actions** tab.
2. Select the latest **Build Android APK** workflow run.
3. Under **Artifacts**, download **JobTracker-debug-apk** (extract the zip to get `app-debug.apk`).
4. You can also trigger a build manually anytime via **Actions → Build Android APK → Run workflow**.

## Publish and Download from GitHub Releases

Push a version tag (for example `v1.0.0`) or publish a release from the GitHub **Releases** tab:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Once the workflow finishes, `app-debug.apk` (and `app-release.apk` if signing secrets are configured) will be attached directly to the release page under **Releases**.

## Optional: Signed Release APK Secrets

The workflow succeeds cleanly without any signing secrets and always produces `app-debug.apk`. To also build a signed `app-release.apk`, add all four secrets under **Settings → Secrets and variables → Actions**:

| Secret Name | Description |
| --- | --- |
| `KEYSTORE_BASE64` | Base64-encoded contents of your `.jks` / `.keystore` file |
| `KEYSTORE_PASSWORD` | Keystore password |
| `KEY_ALIAS` | Key alias inside the keystore |
| `KEY_PASSWORD` | Key password |

On macOS/Linux you can encode a keystore with:

```bash
base64 -w 0 release.keystore
```

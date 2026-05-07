# TinkerTank Android Version

This folder is a standalone Android-focused copy of the Vue app.

- Authentication is disabled.
- Learning progress is saved locally with `localStorage`.
- The app opens directly to Learning Mode.
- Vite uses relative assets so the build can run inside an Android WebView.

## Build Web Assets

```powershell
npm install
npm run build
```

## Create Or Update The Android Project

Capacitor v7 is configured for this project because this machine is using Node 20. After dependencies are installed, run:

```powershell
npx cap add android
npm run android:sync
npm run android:open
```

Android Studio can then build or install the app on your phone. Capacitor v7 Android docs say Android apps are managed through Android Studio and support API 23+ / Android 6 or later.

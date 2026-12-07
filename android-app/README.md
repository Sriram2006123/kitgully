# KitGully for Android

Android app version of the site (Capacitor). All tools run offline from files inside the app. OCR, HEIC and Google Fonts still need internet.

**Ready-made APK:** `KitGully-1.0.apk` in this folder.

## Back up these two files
`kitgully-release.jks` (the signing key) and `keystore.properties` (its password). Every future update must be signed with the same key, or phones will refuse to install it over the old version. Keep copies somewhere safe, such as Google Drive, and never share them or post them online.

## Rebuild after changing the website
```powershell
cd C:\Users\Sriram\Documents\toolbin
node build.js
cd android-app
node copy-site.js
npx cap sync android
cd android
$env:JAVA_HOME="C:\Program Files\Java\jdk-25"
.\gradlew.bat assembleRelease
```
The APK is written to `android\app\build\outputs\apk\release\app-release.apk`. Raise `versionCode` and `versionName` in `android\app\build.gradle` for each update.

## How it differs from the website
- Downloads: Android's WebView can't save browser downloads, so `android-bridge.js` (added only to the app's copy of the site) saves files to **Documents/KitGully** and shows "Saved to …".
- Camera and microphone are asked for only when a tool needs them.
- `android/build.gradle` has a small block that builds the Java 21 plugins with the installed JDK 25.
- The Android SDK was installed by Claude under the app's local data folder. If a build from your own terminal can't find it, ask Claude to rebuild, or install Android Studio.
# KitGully for Windows

Desktop app version of the site, built with Electron. All 619 tools run offline from files inside the app. OCR, HEIC and Google Fonts still need internet.

## Rebuild after changing the website
```powershell
cd C:\Users\Sriram\Documents\toolbin
node build.js
cd desktop
npx electron-builder --win
```
`npm run dist` does the copy and build in one go. Output in `dist/`:
- `KitGully-Setup-<version>.exe`: installer with Start menu and desktop shortcuts
- `KitGully-Portable-<version>.exe`: runs without installing

Raise `version` in package.json for each new release. The app does not update itself: share the new exe.

## Notes
- `main.js` serves the site from `kitgully://app/` with the same security rules as `_headers` (keep the two in sync).
- Outside links open in the normal browser. Downloads ask where to save.
- The exe is not code-signed, so Windows SmartScreen shows "Windows protected your PC" the first time. Click More info → Run anyway.
- On a new computer, run `npm install`, then `node node_modules\electron\install.js` (npm 11 skips Electron's download step).
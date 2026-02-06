# Frontend Debugging Guide: "Blank Screen" (White Screen of Death)

When the frontend returns a 200 OK status but displays a blank white screen, follow this checklist to diagnose and resolve the issue.

## 1. Root Element ID Mismatch
**Symptom**: React mounts to `null` because the target DOM element doesn't exist.
**Check**:
- `index.html`: Look for `<div id="root"></div>`.
- `main.tsx`: Look for `document.getElementById('root')`.
**Fix**: Ensure both IDs match exactly (usually `root` or `app`).

## 2. Missing Providers
**Symptom**: Runtime error "useAuth must be used within an AuthProvider" or similar.
**Check**: `App.tsx` or `main.tsx` must wrap the app with necessary providers.
- `QueryClientProvider` (for React Query)
- `AuthProvider` (for Context)
- `BrowserRouter` (for Routing)

## 3. i18n Initialization Order
**Symptom**: App tries to render translated text before i18n is initialized, causing a suspension or error.
**Check**: `import './i18n'` must happen **before** the initial render in `main.tsx`.

## 4. Environment Variables
**Symptom**: API calls fail silently or crash the app on boot.
**Check**: Ensure `VITE_API_URL` is correctly set in `.env` or defaults to a valid URL.

## 5. Console Errors (If available)
If you can open DevTools (F12):
- **SyntaxError**: Check for invalid JS syntax or missing polyfills.
- **ReferenceError**: Check for undefined variables.
- **Network Error**: Check if `main.tsx` or `index.css` failed to load (404).

## Automated Check (Playwright)
Run the blank screen detection test:
```bash
bun test:e2e
```
This test checks if the `#root` element is populated and if critical UI components (like the Sidebar) are visible.

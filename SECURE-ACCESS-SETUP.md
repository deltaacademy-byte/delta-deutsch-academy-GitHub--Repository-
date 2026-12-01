# DELTA DEUTSCH ACADEMY — Secure App Access

## Intended behavior
- One common password for all academy learning apps.
- Password is checked server-side; it is never stored in the HTML or GitHub.
- Successful login creates a signed 24-hour browser session.
- Every app is stored in a **private** Supabase Storage bucket and opened through a 24-hour signed URL.
- No student profile, student ID, registration, or individual account is required.

## Important: do not publish the original app HTML files in GitHub Pages
A password screen in front of a public HTML file is not real protection: anyone with the direct file URL can bypass the screen. Keep the original app files out of the public repository and upload them only to the private `academy-apps` Storage bucket.

## 1. Supabase project
Project URL currently recorded for this academy:
`https://pgcjnxvitgwyrvdrzgrz.supabase.co`

In Supabase Dashboard:
1. Create a **private** Storage bucket named `academy-apps`.
2. Upload app files using these exact object paths:
   - `wordbook/DELTA_GERMAN_A1_SMART_APP.html`
   - `email-studio/Delta_A1_Email_Writing_Studio_Pro.html`
   - `grammar-master/DELTA_A1_Grammar_Master.html`
   - `word-racer/Delta_German_Word_Racer.html`
3. Do not enable public bucket access. Do not create public read policies for this bucket.
4. In Project Settings → API, copy the **anon/public key**. It is safe to use as the browser's public project key; never use the service-role key in browser code.

## 2. Edge Function secrets
In Supabase Dashboard → Edge Functions → Secrets, add:
- `APP_COMMON_PASSWORD` — choose the one common password and keep it private.
- `APP_SESSION_SECRET` — a separate long random secret (at least 32 random bytes).

Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Never put the service-role key in the HTML, GitHub Pages, or send it to students.

## 3. Deploy Edge Function
Using Supabase CLI from the repository root:
```bash
supabase functions deploy academy-access --project-ref pgcjnxvitgwyrvdrzgrz
```
The function is configured with `verify_jwt = false`; it validates its own signed 24-hour session token and checks the common password on the server.

## 4. Set the browser anon key
Open `secure/index.html` and replace:
`PASTE_SUPABASE_ANON_KEY_HERE`
with the project's anon/public key.

## 5. Enable GitHub Pages
In GitHub repository Settings → Pages, deploy from the `main` branch, root folder. The portal will be:
`https://deltaacademy-byte.github.io/delta-deutsch-academy-GitHub--Repository-/secure/`

Per-app links:
- `.../secure/?app=wordbook`
- `.../secure/?app=email-studio`
- `.../secure/?app=grammar-master`
- `.../secure/?app=word-racer`

## 6. Add more apps
Upload each new HTML file to the private bucket and add its app ID and exact object path to `APP_FILES` in `supabase/functions/academy-access/index.ts`. Add its card and app ID to `secure/index.html`.

## Security notes
- A common password means anyone who receives that password can access all apps. Change it in Edge Function Secrets to revoke future logins.
- Existing signed URLs remain usable until their 24-hour expiry. Keep the original app files private; never leave copies in public GitHub Pages or another public host.
- The 24-hour session is browser-specific. A student entering the password on one device will not automatically unlock another device.
- This protects access to the app files; it is not DRM and cannot prevent an authorized user from copying content after opening it.

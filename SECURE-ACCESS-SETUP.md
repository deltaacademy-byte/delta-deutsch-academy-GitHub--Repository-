# DELTA DEUTSCH ACADEMY — Secure App Access

## Intended behavior
- One common Academy password for all four learning apps.
- No Student Portal, Admin Portal, student profile, student ID, or individual login.
- Successful login creates a signed 24-hour session.
- Apps stay in the private Supabase Storage bucket `academy-apps`.
- Edge Function returns a signed URL with inline display (`download: false`) so HTML opens as a webpage.

## Exact Storage object paths expected by the current Edge Function

The following object paths must exist in the private bucket named exactly `academy-apps`:

| App | Exact object path |
|---|---|
| German A1 Smart Wordbook | `wordbook/German-A1-Wordbook-v2.html` |
| Email Writing Studio | `email-studio/Delta_A1_Email_Writing_Studio_Pro(2).html` |
| A1 Grammar Master | `grammar-master/DELTA_A1_Grammar_Master_v2.html` |
| German Word Racer | `word-racer/Delta_German_Word_Racer_v5(1).html` |

Folder names and filenames are case-sensitive. The files must be uploaded inside the matching folders, not just at the bucket root.

## Important: deploy the current Edge Function

Changing the GitHub file does **not** automatically deploy the Supabase Edge Function. The committed source is `supabase/functions/academy-access/index.ts`. It must use:

```ts
createSignedUrl(path, 24*60*60, { download: false })
```

After any source change, redeploy the function:

```bash
supabase functions deploy academy-access --project-ref pgcjnxvitgwyrvdrzgrz
```

In Supabase Dashboard, check Edge Functions → `academy-access` → Code and confirm the deployed code includes `{ download: false }`.

## Required Edge Function secrets
- `APP_COMMON_PASSWORD` — the shared Academy password.
- `APP_SESSION_SECRET` — a separate long random secret (at least 32 random bytes).
Supabase automatically provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Never place the service-role key or common password in browser code or GitHub.

## Storage requirements
- Bucket name: `academy-apps`
- Bucket must be **Private**.
- Do not create public read policies.
- Upload the four files to the exact object paths in the table above.
- Check each object's Content-Type is `text/html`.

## Troubleshooting
- Error says `Storage file পাওয়া যায়নি`: bucket name, folder path, exact filename, and capitalization do not match.
- App opens as raw HTML/source or downloads: redeploy the current Edge Function and verify deployed code includes `download: false`; also verify object Content-Type is `text/html`.
- Error says access service is not configured: check both required Edge Function secrets.
- Error says password incorrect: check `APP_COMMON_PASSWORD`.

## Main portal
GitHub Pages root opens the common-password portal. No profile portal is part of this access flow.

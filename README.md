# DELTA DEUTSCH ACADEMY — Learning Apps

Simple common-password access portal for the academy's four German A1 learning apps.

## Main portal
- `index.html` — the Common Academy Password portal (no student profile or individual login).
- `secure/index.html` — secure app selection and access interface.
- `SECURE-ACCESS-SETUP.md` — setup notes for Supabase private storage and the access function.
- `supabase/functions/academy-access/index.ts` — server-side common-password verification and signed app links.

## Apps
- German A1 Smart Wordbook
- Email Writing Studio
- A1 Grammar Master
- German Word Racer

## Access model
Students use one shared Academy password. No Student Portal, Student Profile, Admin Portal, student ID, or individual account login is used by this app portal.

The original HTML app files must remain in the private Supabase Storage bucket. Do not upload them to the public GitHub Pages repository. Never place the Supabase service-role key or common password in browser code.

## GitHub Pages
Enable GitHub Pages from the `main` branch and root folder. The main portal is:
https://deltaacademy-byte.github.io/delta-deutsch-academy-GitHub--Repository-/

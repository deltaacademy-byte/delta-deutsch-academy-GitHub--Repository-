# DELTA DEUTSCH ACADEMY — Student Portal

Student-only portal for German language courses (A1–B2), lessons, notes, vocabulary, quizzes and learning progress.

## Project files
- `index.html` — Bengali student login and dashboard interface.
- `styles.css` — responsive academy-branded styles.
- `app.js` — Supabase Auth and student dashboard client.
- `supabase-schema.sql` — database tables, profile trigger and Row Level Security policies.

## Setup
1. In Supabase SQL Editor, run the complete `supabase-schema.sql` file.
2. In Supabase Authentication > Users, create student accounts manually. Public self-registration is not provided by this portal.
3. Create your own Auth user and promote it to academy admin using the SQL comment at the bottom of the schema file.
4. Add courses, lessons and enrollments in Supabase Table Editor.
5. Keep PDFs/videos in a private Storage bucket and configure Storage policies or signed URLs.
6. Configure the 24-hour session lifetime in Supabase Auth settings; browser-side timers alone do not enforce server-side expiry.
7. Enable GitHub Pages from repository Settings > Pages, selecting the `main` branch and `/(root)`.

The browser uses only the Supabase Project URL and Publishable Key. Never add a Supabase Secret or service_role key to this repository.

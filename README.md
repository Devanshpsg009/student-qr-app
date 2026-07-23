# Student QR entry verification

## 1. Set up Supabase
1. Create a project at supabase.com
2. Open SQL Editor, paste and run `supabase-schema.sql`
3. Go to Project Settings -> API, copy the Project URL and anon public key

## 2. Configure environment
Copy `.env.example` to `.env.local` and fill in your Supabase URL and anon key.

## 3. Run locally
```
npm install
npm run dev
```
Visit http://localhost:3000

## 4. Deploy to Vercel
1. Push this folder to a GitHub repo
2. Import the repo in Vercel
3. Add the two env vars (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY) in Vercel project settings
4. Deploy

## How it works
- `/register` — student fills a form, gets saved to Supabase, receives a QR code encoding only their unique student id
- `/scan` — volunteer opens this on their phone browser at the gate, camera decodes the QR, app looks up the id live in Supabase, shows the student's details, and marks them as checked in
- Scanning an already-checked-in QR shows a duplicate warning instead of verifying again

## Note on camera access
Browsers only allow camera access over HTTPS (or localhost). Vercel deployments are HTTPS by default, so this works out of the box once deployed — no extra setup needed.

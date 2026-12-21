# DineFlow (Phase 1)
## Run and deploy
Needs Node 22, Git, and GitHub, Supabase and Vercel accounts.
1. `npm install`
2. Create a Supabase project (Mumbai region). Then:
   `npx supabase init` (once), `npx supabase login`, `npx supabase link --project-ref YOUR_REF`, `npx supabase db push`
3. Create `.env.local` with the two VITE_ values from `.env.example` (Project Settings, API). Run `npm run dev`; you should see 20 tables.
4. In Supabase Authentication settings: minimum password length 8, require lowercase, uppercase, digits and symbols. Set the Site URL to your Vercel URL.
5. Create `.env.admin` with the three secret values, run `npm run create-admin`, delete the file.
6. `git init && git add . && git commit -m "Phase 1" && git branch -M main`, then `git remote add origin YOUR_REPO_URL && git push -u origin main`
7. In Vercel: Add New Project, import the repo (Vite preset), add the two VITE_ variables, Deploy. Later pushes deploy automatically.

Never put the service role key in Vercel or in any VITE_ variable. 

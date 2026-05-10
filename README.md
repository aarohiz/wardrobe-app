# 👗 Wardrobe Stylist

AI-powered outfit planner with persistent wardrobe. Built with Next.js, Supabase, and Anthropic Claude.

**Stack (all free tiers):**
- **Next.js 14** — frontend + API routes
- **Vercel** — hosting & deployment (free hobby tier)
- **Supabase** — PostgreSQL database + file storage (free tier: 500 MB DB, 1 GB storage)
- **Anthropic Claude** — AI outfit suggestions

---

## 🚀 Deploy in ~10 minutes

### Step 1 — Set up Supabase

1. Go to [supabase.com](https://supabase.com) → **New project** (free)
2. Choose a name, set a database password, pick a region close to you
3. Wait ~2 min for provisioning
4. Go to **SQL Editor** → **New Query**
5. Paste the entire contents of `supabase/schema.sql` and click **Run**
   - This creates the `items` and `plans` tables and the `wardrobe` storage bucket
6. Go to **Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> ⚠️ Free tier note: Projects pause after **7 days of inactivity**. Wake them up by visiting the Supabase dashboard. For personal daily use this is fine — it resumes in ~10 seconds when you visit the app.

### Step 2 — Get an Anthropic API key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. **API Keys** → **Create Key**
3. Copy it → `ANTHROPIC_API_KEY`

> The AI Stylist uses Claude Sonnet. Costs are very low (~$0.003 per suggestion). Anthropic has a free credit tier for new accounts.

### Step 3 — Deploy to Vercel

#### Option A: Deploy from GitHub (recommended)

1. Push this repo to GitHub:
   ```bash
   git init
   git add .
   git commit -m "initial commit"
   gh repo create wardrobe-stylist --public --push
   # or use the GitHub web UI
   ```
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo
3. Under **Environment Variables**, add:
   ```
   NEXT_PUBLIC_SUPABASE_URL      = https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY = your-anon-key
   ANTHROPIC_API_KEY             = sk-ant-your-key
   ```
4. Click **Deploy** — done in ~2 min

#### Option B: Deploy with Vercel CLI

```bash
npm install -g vercel
vercel
# Follow prompts, then:
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add ANTHROPIC_API_KEY
vercel --prod
```

---

## 💻 Local development

```bash
# 1. Install dependencies
npm install

# 2. Create your .env.local
cp .env.local.example .env.local
# Fill in your three env vars

# 3. Run dev server
npm run dev
# Open http://localhost:3000
```

---

## 📁 Project structure

```
wardrobe-app/
├── app/
│   ├── api/
│   │   ├── items/
│   │   │   ├── route.ts          # GET all items, POST new item
│   │   │   └── [id]/route.ts     # DELETE item + its image
│   │   ├── plans/
│   │   │   └── route.ts          # GET all plans, PUT/upsert a day plan
│   │   └── suggest/
│   │       └── route.ts          # POST → AI outfit suggestion
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx                  # Main app UI (closet + planner + stylist)
│   └── page.module.css
├── lib/
│   └── supabase.ts               # Supabase client + TypeScript types
├── supabase/
│   └── schema.sql                # Run this once in Supabase SQL editor
├── .env.local.example
├── next.config.js
├── package.json
└── tsconfig.json
```

---

## 🔒 Adding user authentication (optional upgrade)

The app currently uses `user_id = 'default'` (single-user mode). To add Supabase Auth:

1. Enable **Email Auth** in Supabase → Authentication → Providers
2. Wrap the app with `@supabase/auth-helpers-nextjs`
3. Replace `const USER_ID = 'default'` in each API route with the session user's ID
4. Update the RLS policies in `schema.sql` to scope by `auth.uid()`

---

## 📊 Free tier limits to watch

| Resource | Free limit | This app's usage |
|----------|-----------|-----------------|
| Supabase DB | 500 MB | ~1 KB per item, fine for hundreds |
| Supabase Storage | 1 GB | ~1–3 MB per clothing photo |
| Supabase Storage per file | 50 MB | Plenty for clothing photos |
| Vercel builds | 100/month | More than enough |
| Vercel bandwidth | 100 GB/month | Fine for personal use |
| Anthropic | Pay-per-use | ~$0.003/suggestion |

**Storage math:** 1 GB ÷ ~2 MB per photo = ~500 photos before you'd need to upgrade or compress images.

---

## 🛠 Customization ideas

- **Add auth** (see above) to support multiple users
- **Real weather API** — swap mock weather with `api.open-meteo.com` (free, no key needed)
- **Outfit history** — add a `wear_log` table to track what you wore and avoid repeats
- **Wear count** — track how often each item gets worn
- **Export** — generate a weekly PDF plan

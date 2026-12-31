# UP PharmaComply — UP FSDA Circular 3208 & UPPC Compliance Suite

Full-stack compliance platform for retail medical stores and hospital-attached pharmacies across all 75 districts of Uttar Pradesh under **Circular No. FSDA/OC/2026-27/3208** (effective November 1, 2026).

## Stack
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4 (deployed on **Vercel**)
- **Backend API:** Node.js + Express + `pg` (`server/`, deployed on **Render** via `render.yaml`)
- **Database:** **Neon Postgres** (multi-store branches, medicine stock, PTR/PTC, checklists, inspection logs)
- **UI Sources:** React Bits (`Silk`), Magic UI (`RetroGrid`, `NumberTicker`, `BorderBeam`, `ShimmerButton`), Uiverse (glow button, toggle, glass card), 21st.dev (KPI & comparison matrix layouts)

## Key Features
1. **Multi-Store & Hospital Chain Dashboard:** Manage multiple retail branches or hospital OP/IP/ICU counters with independent Form 20/21 licences, UPPC pharmacist credentials, stock ledgers, and QR codes.
2. **Smart CSV / Excel Importer (Marg, Busy, Vyapar, Excel):** Drag-and-drop `.csv` / `.xlsx` / `.xls` upload with automatic column mapping, preview, replace/merge modes, and instant weekly timestamp sync.
3. **Bilingual English / हिंदी Toggle:** Live toggle across navigation, hero, overdue banner, checklist, public consumer view, and counter QR posters.
4. **Expiry Alerts, Weekly Reminder & Inspection Log + PDF Report:** Flags expired and ≤30/60/90-day items, warns when stock is >6 days old, logs Drug Inspector visits, and generates downloadable **PDF readiness reports** (`jspdf` + `jspdf-autotable`).
5. **Custom QR Poster Templates & WhatsApp Sharing:** Print **A4 Wall Poster**, **4×6" Counter Tent Card**, or **Billing Desk Sticker**, download SVG, and share links or weekly update reminders on WhatsApp.

## Local Development
```bash
# 1. Start the Express + Neon Postgres API
cd server
cp .env.example .env   # set your Neon DATABASE_URL
npm install
npm start              # http://localhost:4000

# 2. Start the Vite React frontend (proxies /api -> localhost:4000)
cd ..
npm install
npm run dev            # http://localhost:5173
```

## Deployment
- **Neon:** Run `server/schema.sql` against your Neon project database.
- **Render:** Connect this GitHub repo using `render.yaml` (`rootDir: server`). Set `DATABASE_URL` and `CORS_ORIGIN` (your Vercel URL).
- **Vercel:** Connect this GitHub repo (or deploy with `vercel --prod`). Set `VITE_API_BASE_URL` to your Render backend URL (e.g., `https://up-pharmacomply-api.onrender.com`).

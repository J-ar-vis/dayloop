# DayLoop — Daily Habit Tracker & Analytics Engine

**Live Web App:** https://j-ar-vis.github.io/dayloop/

DayLoop is a checkbox-first daily habit tracker built on a **100% free-tier** serverless stack. Log daily habits in one click, add actual minutes, notes, or skip reasons, and turn every tick into rich Recharts analytics, streaks, insights, and a GitHub-style green-square heatmap.

---

## Key Features
- **Private Accounts & RLS:** Supabase Auth (Email + Google OAuth) with PostgreSQL Row Level Security (`auth.uid() = user_id`) and auto-seeded default categories via SQL trigger.
- **Flexible Recurrence Engine:** Daily, specific weekdays (Mon–Sun), custom date ranges, whole month, whole year, or one-off habits—computed on the fly in local time.
- **Today Checklist:** Optimistic checkbox updates with rollback, actual minutes, notes, and "Skip with reason".
- **Calendar & Green-Square Heatmap:** Mon–Sun monthly completion grid + full-year GitHub-style green-square heatmap with day drill-down.
- **Analytics Dashboard:** Daily / Weekly / Monthly / Yearly / Custom views, Expected vs. Achieved grouped bar chart, Completion % trend with 80% target line, Category Time & Status donut charts, per-category sparklines, streaks, smart insights, and CSV export.
- **Multi-Tier Free Reminders:** In-app notification bell, browser notifications, Web Push (`sw.js` + Supabase Edge Function), and Google/Apple Calendar `.ics` export with `VALARM` triggers.
- **Chrome Extension (MV3):** Toolbar popup (`extension/`) to tick habits, **quick-add new habits & reminders**, and display a live remaining badge—synced in real time with the web app.
- **macOS Apple Reminders Bridge:** Optional `osascript` two-way sync (`scripts/mac-reminders-sync.mjs`) + native Apple Reminders desktop widget & Shortcuts menu bar quick-add.
- **Installable PWA & Themes:** Dark/Light mode toggle, offline warning banner, and lazy-loaded route chunks.

---

## Architecture

```mermaid
flowchart LR
    Web["React + Vite + Tailwind (GitHub Pages)"] -->|"Auth & REST + RLS"| Supa["Supabase PostgreSQL"]
    Ext["Chrome Extension MV3"] -->|"Auth & REST + RLS"| Supa
    Mac["macOS Reminders Bridge (osascript)"] <-->|"Two-way Sync"| Supa
```

---

## Tech Stack (100% Free Tier)
- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend & Auth:** Supabase (PostgreSQL + RLS + Edge Functions)
- **Hosting & CI/CD:** GitHub Pages + GitHub Actions (`npm run lint`, `npm test`, `npm run build`)
- **Testing:** Vitest

---

## Local Setup

```zsh
git clone https://github.com/J-ar-vis/dayloop.git
cd dayloop
npm install
cp .env.example .env.local
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local
npm run dev
```

Run checks:
```zsh
npm run lint
npm test
npm run build
```

---

## Chrome Extension (Free Unpacked Install)
1. Download `dayloop-chrome-extension.zip` from **GitHub Releases** (or use the `extension/` folder directly).
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Sign in with your DayLoop account—tick habits or click **+ Add** to create habits/reminders that sync across every device.

---

## macOS Apple Reminders Sync (Optional)
```zsh
npm run sync:mac
```
Allow macOS Reminders access on the first prompt, then pin Apple's built-in **Reminders** Desktop Widget set to the **`DayLoop`** list!

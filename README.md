# OvaLoop Platform

Short-form social care, irregular-cycle tracking, and verified OB/GYN telehealth for PCOS & fertility.

## Repository Structure

```text
ovaloop-platform/
├── apps/
│   ├── mobile/                  # Expo (React Native + TypeScript) iOS & Android app
│   └── web-portal/              # Next.js (App Router) Doctor & Creator Studio
├── supabase/
│   ├── migrations/              # PostgreSQL schema & Row-Level Security policies
│   └── functions/               # Edge functions (Cloudflare Stream webhook)
└── packages/
    └── shared-types/            # Shared TypeScript interfaces & phenotype scoring
```

## Quick Start

1. Copy `.env.example` to `.env` and fill in your Supabase, Cloudflare Stream, and Daily.co keys.
2. Push database migrations: `supabase db push`
3. Install dependencies: `pnpm install`
4. Run mobile app: `pnpm dev:mobile`
5. Run creator/doctor web portal: `pnpm dev:web`

---
name: web-app-development
description: Guides building modern web applications with React, Next.js, Vue, Nuxt, Svelte, and HTML/CSS stacks. Covers architecture, routing, state management, API integration, authentication, responsive layout, performance, SEO, and deployment. Use when creating or extending web apps, SPAs, SSR sites, dashboards, admin panels, or landing pages.
---

# Web App Development

## When to Apply

Use for browser-based applications: SPAs, SSR/SSG sites, dashboards, admin panels, e-commerce, SaaS frontends, and PWAs that run primarily in the browser.

## Stack Selection

| Need | Default Stack | Alternatives |
|------|---------------|--------------|
| Full-stack React + SEO | Next.js (App Router) | Remix, Nuxt (Vue) |
| SPA / internal tool | React + Vite | Vue + Vite, SvelteKit |
| Content-heavy / marketing | Astro + islands | Next.js SSG |
| Simple static site | HTML + Tailwind | Astro |
| PHP backend + UI | Laravel + Blade/Livewire | — |

Detect stack from `package.json`, `next.config.*`, `vite.config.*`, or `nuxt.config.*`. Match existing conventions before introducing new frameworks.

## Project Structure (React/Next.js)

```
src/
├── app/ or pages/       # Routes
├── components/
│   ├── ui/              # Reusable primitives
│   └── features/        # Domain-specific
├── lib/                 # Utils, API client, constants
├── hooks/
├── types/
└── styles/
```

## Core Workflow

### 1. Requirements
- Define user roles, core flows, and data sources (REST, GraphQL, Supabase, Firebase)
- Choose rendering: CSR, SSR, SSG, or ISR based on SEO and freshness needs

### 2. Foundation
- Set up routing, layout shell, design tokens (CSS variables or Tailwind config)
- Configure API client with base URL, auth headers, error handling
- Add environment variables via `.env.local` (never commit secrets)

### 3. Features
- Build page-by-page: layout → data fetching → UI → interactions → edge cases
- Prefer server components (Next.js) for data fetching when possible
- Use client components only for interactivity

### 4. Quality Gates
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] Loading, empty, and error states on every async view
- [ ] Form validation with accessible error messages
- [ ] Auth: protected routes, token refresh, logout
- [ ] Lighthouse: LCP < 2.5s, CLS < 0.1
- [ ] SEO: meta tags, Open Graph, semantic HTML (if public-facing)

## API Integration

```typescript
// lib/api.ts — centralize fetch logic
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!res.ok) throw new ApiError(res.status, await res.text());
  return res.json();
}
```

- Use React Query / SWR for client-side caching
- Handle 401 → redirect to login; 403 → show forbidden; 5xx → retry with backoff

## Authentication Patterns

| Pattern | When |
|---------|------|
| JWT in httpOnly cookie | Most SPAs with own backend |
| NextAuth / Auth.js | Next.js apps |
| OAuth (Google, GitHub) | Social login |
| Session + CSRF | Server-rendered forms |

Never store tokens in `localStorage` for sensitive apps.

## State Management

- **Local UI state**: `useState`, `useReducer`
- **Server/async state**: TanStack Query, SWR
- **Global client state**: Zustand or Context (sparingly)
- Avoid Redux unless app complexity demands it

## Performance Checklist

- Code-split routes with dynamic `import()`
- Optimize images: WebP/AVIF, `next/image`, explicit dimensions
- Lazy-load below-fold content
- Debounce search inputs; virtualize long lists
- Prefetch critical routes on hover/focus

## Deployment

| Platform | Best For |
|----------|----------|
| Vercel | Next.js, static |
| Netlify | Static, Astro |
| Cloudflare Pages | Edge-first |
| VPS + Docker | Full control, custom backend |

Set `NODE_ENV=production`, enable HTTPS, configure CORS on API.

## Security Essentials

- Sanitize user input; escape output (XSS)
- Use CSP headers
- Validate on server, not just client
- Rate-limit auth endpoints
- Keep dependencies updated (`npm audit`)

## Pair With

- **ui-ux-pro-max**: design system, colors, typography, UX rules
- **database-development**: schema, queries, migrations for backend data

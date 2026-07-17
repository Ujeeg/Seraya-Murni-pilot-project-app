# Dashboard — Page Override

> Overrides `design-system/seraya-admin/MASTER.md` for `/dashboard` only.

## Brand Override (KEEP existing tokens)

Seraya sudah punya brand collateral (eas.works.studio 2026). **Jangan** ganti ke palet biru generik dari MASTER.

| Role | Hex | Source |
|------|-----|--------|
| Primary | `#3C2A21` | `brand.colors.primary` |
| Accent/CTA | `#B3541E` | `brand.colors.terracotta` |
| Background | `#F9F7F2` | `brand.colors.background` |
| Success | `#4A6741` | status OK |
| Warning | `#C9851A` | unpaid / pending |
| Danger | `#A63D2F` | alert |

Typography: **Fraunces** (display) + **DM Sans** (body) — sudah di `layout.tsx`, bukan Fira Code/Sans dari MASTER.

## Layout (Density 8/10)

- Hero status strip + date picker di atas
- KPI grid 4 kolom (`sm:2`, `xl:4`) — bullet-chart mental model
- Charts 2 kolom di `lg+`
- Quick actions di bawah

## Charts (dari `--domain chart`)

- **Tipe:** Bar chart untuk per-cabang; KPI numerik selalu terlihat (bukan hanya di tooltip)
- **A11y:** Legend + label teks; jangan andalkan warna saja
- **Status colors:** terracotta = order, primary-light = botol
- **Hindari:** animasi real-time tanpa `prefers-reduced-motion` (data refresh per tanggal, bukan streaming)

## Next.js (dari `--stack nextjs`)

- Pertimbangkan `loading.tsx` route-level menggantikan `useState` + skeleton manual
- Reserve space chart: `ResponsiveContainer height={260}` ✓

## Motion (Dial 4/10 — Standard)

- Stat cards: fade-in subtle, **tanpa** `back.out` overshoot
- Skeleton pulse: sudah ada + `prefers-reduced-motion` ✓

## Checklist halaman ini

- [x] Lucide icons (bukan emoji)
- [x] Nilai KPI selalu terlihat di StatCard
- [x] Nilai chart ditampilkan sebagai teks di atas grafik
- [ ] `loading.tsx` untuk streaming (future)
- [x] Focus ring pada tombol/link interaktif

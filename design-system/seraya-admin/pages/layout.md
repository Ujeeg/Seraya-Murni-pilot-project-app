# Admin Shell Layout — Page Override

> `(admin)/layout.tsx` — wrapper semua halaman admin.

## Navigation (plugin: sidebar + bottom nav)

- Desktop: fixed sidebar 256px, collapsible
- Mobile: drawer + bottom nav 5 item (4 utama + Menu)
- Skip link ke `#main-content` ✓
- `pb-24` main pada mobile (hindari overlap bottom nav)

## Sticky header

- `sticky top-0 z-30` dengan backdrop blur
- Tidak menutupi konten pertama (padding main cukup) ✓

## Safe areas

- `.mobile-bottom-nav` + `env(safe-area-inset-bottom)` ✓

## A11y

- `aria-label` pada nav mobile
- `aria-label` pada tombol menu buka/tutup
- Focus ring pada semua nav links
- `aria-current="page"` pada link aktif

## Bottom nav limit

- ≤5 item ✓ (Dashboard, Order, Input, Map, Menu)
- Customer/Kurir/Botol via drawer Menu

## Checklist

- [x] Skip link
- [x] Safe area bottom nav
- [x] `motion-reduce:transition-none`
- [x] Focus visible nav links

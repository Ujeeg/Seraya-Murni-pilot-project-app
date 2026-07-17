# Seraya Admin — Full UI/UX Audit

> Audit tanggal 2026-07-17 menggunakan **ui-ux-pro-max** + checklist `MASTER.md`.
> Brand Seraya (`brand.ts`) selalu menang atas palet generik plugin.

## Ringkasan per Halaman

| Halaman | Route | Grade | Isu utama | Status |
|---------|-------|-------|-----------|--------|
| Login | `/login` | B+ | Error tanpa `role="alert"` | ✅ Fixed |
| Dashboard | `/dashboard` | A- | Date label, chart a11y | ✅ Fixed |
| Daftar Order | `/orders` | C+ | Table selects tanpa label, filter buttons | ✅ Fixed |
| Input Order | `/orders/new` | A- | Form labels | ✅ Fixed |
| Pending Map | `/pending-map` | A- | Card keyboard, kurir label | ✅ Fixed |
| Customer | `/customers` | C | Placeholder-only inputs, inkonsisten styling | ✅ Fixed |
| Kurir | `/couriers` | C | Placeholder-only, filter buttons | ✅ Fixed |
| Botol di Customer | `/bottle-tracing` | B | Search tanpa label, filter buttons | ✅ Fixed |
| Shell Layout | `(admin)/layout` | A | Skip link ✓, bottom nav focus | ✅ Fixed |

## Komponen Shared

| Komponen | Grade | Isu | Status |
|----------|-------|-----|--------|
| `AdminSidebar` | B+ | `aria-current`, focus ring nav | ✅ Fixed |
| `PaymentToggle` | B | `aria-label` switch, label metode bayar | ✅ Fixed |
| `CustomerEditModal` | C+ | `role="dialog"`, labels, backdrop close | ✅ Fixed |
| `DashboardCharts` | A | Nilai numerik selalu terlihat | ✅ Fixed |
| `globals.css` | A- | `btn-*` focus ring | ✅ Fixed |

## Pola Global (terapkan di semua halaman)

1. **Label form** — setiap input/select punya `<label htmlFor>` atau `aria-label`
2. **Filter chips** — `type="button"`, `aria-pressed`, class `btn-secondary`
3. **Tabel mobile** — wrapper `table-responsive` / `overflow-x-auto`
4. **Loading** — skeleton (dashboard/orders) atau `aria-live="polite"`
5. **Error** — `role="alert"`
6. **Focus** — `focus-visible:ring-terracotta` pada interaktif
7. **Typography** — `font-display` pada semua `<h1>`

## Future (belum diimplementasi)

- [x] `loading.tsx` route-level (Next.js streaming)
- [x] Bulk actions pada tabel order
- [x] Focus trap di modal (`useFocusTrap`)
- [x] Pagination UI (`?page=` + komponen Pagination)
- [x] Hapus default credentials demo di login page

## Page Overrides

```
design-system/seraya-admin/pages/
├── dashboard.md
├── pending-map.md
├── orders-new.md
├── login.md
├── orders.md
├── customers.md
├── couriers.md
├── bottle-tracing.md
└── layout.md
```

# Customer — Page Override

> `/customers` — CRUD customer + GPS.

## Layout

- Header + CTA "Customer Baru"
- Search bar dengan label
- Form inline (toggle) + tabel
- Modal edit (`CustomerEditModal`)

## Form UX (severity High)

- **Jangan** placeholder-only label
- Nama, telepon, cabang: label + `htmlFor`
- Geo: `GeoLocationField` dengan label "Alamat & Lokasi GPS" ✓

## Tabel

- `min-w-[700px]` + overflow scroll
- Edit button: `type="button"`, focus ring, touch target

## Konsistensi

- `font-display` pada h1
- `btn-primary` / `btn-secondary` (bukan raw `bg-primary`)
- Skeleton atau `aria-live` saat loading

## Checklist

- [x] Label pada semua form fields
- [x] Styling konsisten dengan halaman lain
- [x] Modal a11y (dialog role)

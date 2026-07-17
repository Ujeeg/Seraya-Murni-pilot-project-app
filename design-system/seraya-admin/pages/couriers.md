# Kurir — Page Override

> `/couriers` — manajemen kurir per cabang.

## Layout

- Filter cabang (chip buttons)
- Form tambah kurir (toggle)
- Tabel read-only dengan badge status

## Form UX

- Label pada nama, telepon, cabang
- `type="tel"` + `inputMode="tel"` untuk telepon
- Submit: `btn-primary` + loading feedback

## Filter

- `type="button"`, `aria-pressed`, `btn-secondary` pattern

## Checklist

- [x] Label form (bukan placeholder-only)
- [x] Filter chip konsisten
- [x] Badge status: `badge-success` / `badge-muted`

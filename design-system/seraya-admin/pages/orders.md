# Daftar Order — Page Override

> `/orders` — tabel operasional dengan inline edit.

## Layout

- Header: total order + revenue summary
- Filter bar: tanggal, chip cabang, unpaid toggle
- Tabel: `min-w-[1050px]` + `table-responsive`

## Table UX (plugin: `--domain ux` Table Handling)

- Horizontal scroll di mobile ✓
- Inline select kurir + status delivery per row
- `PaymentToggle` untuk pembayaran
- Skeleton saat loading (`OrdersTableSkeleton`)

## A11y

- Setiap `<select>` di tabel punya `<label class="sr-only">`
- Filter date: `htmlFor` + `id`
- Filter button: `type="button"`
- Chip filter: `aria-current` via Link active state

## Hindari

- Select tanpa label di dalam tabel
- Loading tanpa placeholder (CLS)

## Checklist

- [x] `table-responsive` wrapper
- [x] Label sr-only pada selects tabel
- [x] Skeleton loading
- [x] Pagination UI (API `?page=` + `Pagination` component)

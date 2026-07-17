# Botol di Customer — Page Override

> `/bottle-tracing` — tracking deposit botol.

## Layout

- KPI cards: total botol + jumlah customer
- Filter cabang
- Tabel ringkasan per cabang (saat "Semua")
- Tabel detail customer + search

## Data display

- Angka botol selalu terlihat (badge + teks) — selaras chart a11y guideline
- Search dengan label `sr-only`

## Interaksi

- Refresh: `type="button"`, `btn-secondary`
- "Lihat detail" cabang: filter drill-down

## Checklist

- [x] KPI numerik prominent
- [x] Search labeled
- [x] Filter `aria-pressed`
- [x] `aria-live` pada loading state

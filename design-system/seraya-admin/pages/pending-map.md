# Pending Map — Page Override

> Overrides `design-system/seraya-admin/MASTER.md` for `/pending-map`.

## Brand Override

Tetap pakai token Seraya (`brand.ts`). Pin peta: terracotta `.map-pin`, bukan biru generik dari MASTER.

## Layout (split map + list)

- **Desktop (`xl+`):** peta 3/5 + daftar order 2/5
- **Mobile:** stack vertikal — peta di atas, list di bawah
- Tinggi peta reserved: `420px` (hindari CLS saat Leaflet load)

## Map UX (plugin: anti-pattern "No map integration" ✓)

- Leaflet + `MapFitBounds` untuk auto-zoom
- Overlay teks jika order tanpa koordinat GPS
- Popup marker: nama, order#, qty, alamat
- Sinkron pilih: klik marker ↔ highlight card list

## Interaksi (quick-reference §1–2)

| Aturan | Implementasi |
|--------|--------------|
| Touch target ≥44px | Filter cabang pakai `btn-secondary` + padding |
| `cursor-pointer` | Card order & filter cabang |
| Keyboard nav | Card selectable via `button`, bukan `div` onClick |
| Label form | Select kurir punya `<label>` (sr-only OK) |
| Loading feedback | `aria-live="polite"` + overlay, bukan silent wait |
| Focus visible | Semua `button`/`a`/`select` |

## Hindari

- `div` sebagai satu-satunya kontrol klik tanpa role/keyboard
- Select kurir tanpa label (severity: High)
- Nested `<button>` di dalam `<button>` — pisah area pilih vs aksi

## Checklist

- [x] Peta terintegrasi dengan daftar order
- [x] Status koordinat ditampilkan di header ("X dengan koordinat")
- [x] Empty state + link kembali ke hari ini
- [x] Semantik keyboard pada card order
- [ ] Real-time refresh (future — bukan streaming chart)

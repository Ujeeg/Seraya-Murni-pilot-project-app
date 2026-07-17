# Input Order — Page Override

> Overrides `design-system/seraya-admin/MASTER.md` for `/orders/new`.

## Brand Override

Token Seraya. Ringkasan harga di sidebar kanan — sticky di desktop (`lg:sticky lg:top-20`).

## Form UX (plugin `--domain ux`)

| Pedoman | Status |
|---------|--------|
| **Form Labels** — setiap input punya label terasosiasi | `htmlFor` + `id` pada semua field |
| **Inline Validation** — validasi on blur/submit, bukan hanya submit | Error customer on submit + `role="alert"` |
| **Submit Feedback** — loading → sukses/error | "Menyimpan..." + disabled state ✓ |

## Struktur halaman

1. Cabang (chip selector)
2. Customer search (+ peta opsional)
3. Detail order (muncul setelah customer dipilih — progressive disclosure ✓)
4. Sidebar ringkasan harga + CTA

## Touch & density

- Qty stepper: `touch-target` (min 44×44) ✓
- Quick qty chips 1–4: `min-h-9 min-w-9`
- CTA full-width di mobile sidebar

## Hindari

- Placeholder-only label (field "Catatan" sudah punya label ✓)
- Submit tanpa feedback loading
- Deposit edit tanpa reset ke suggested

## Checklist

- [x] Progressive disclosure setelah customer dipilih
- [x] Label terasosiasi pada field form
- [x] Focus ring pada chip cabang
- [x] Error announcement (`role="alert"`)
- [x] Validasi customer on blur (future enhancement)

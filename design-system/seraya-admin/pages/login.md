# Login — Page Override

> `/login` — halaman publik, tanpa sidebar.

## Layout

- Split 50/50 desktop: brand panel kiri + form kanan
- Mobile: form only + logo kecil
- `min-h-screen` (bukan `100vh` fixed — hindari mobile chrome issue)

## Form UX

- Email + password: label terasosiasi ✓, `autoComplete` ✓
- Error: `role="alert"`
- Submit: loading state "Masuk..." + disabled
- Input type semantik: `email`, `password`

## Brand

- Gradient panel: primaryDark → primary → terracotta
- Blob dekoratif: `aria-hidden`
- Logo SVG resmi

## Checklist

- [x] Kontras teks putih di panel gradient
- [x] Focus ring pada submit
- [ ] Hapus default credentials demo (security, bukan UX)

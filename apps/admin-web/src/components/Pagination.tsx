interface Props {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, pageSize, total, onPageChange }: Props) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  if (totalPages <= 1) {
    return (
      <p className="text-sm text-muted">
        {total === 0 ? "Tidak ada data" : `Menampilkan ${total} item`}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        Menampilkan {from}–{to} dari {total}
      </p>
      <nav className="flex items-center gap-1" aria-label="Paginasi">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="btn-secondary !px-3 !py-1.5 !text-xs disabled:opacity-40"
        >
          Sebelumnya
        </button>
        <span className="px-2 text-sm text-muted" aria-current="page">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="btn-secondary !px-3 !py-1.5 !text-xs disabled:opacity-40"
        >
          Berikutnya
        </button>
      </nav>
    </div>
  );
}

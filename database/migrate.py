#!/usr/bin/env python3
"""
Migrasi data Origimilk dari Excel (AppSheet) ke PostgreSQL.
Sumber:
  - DatabaseOrigimilkMarketing .xlsx / Database_Marketing.xlsx
  - Laporan Lapangan Produksi.xlsx (opsional)
  - Absen Karyawan.xlsx (opsional)
"""

from __future__ import annotations

import re
import sys
import uuid
from collections import Counter, defaultdict
from datetime import date, datetime, time, timedelta
from decimal import Decimal
from pathlib import Path

import openpyxl
import psycopg2
import psycopg2.extras
import bcrypt

# ---------------------------------------------------------------------------
# Konfigurasi
# ---------------------------------------------------------------------------

DB_URL = "postgresql://origimilk:origimilk_dev@localhost:5432/origimilk"
BASE_DIR = Path(__file__).parent
SCHEMA_FILE = BASE_DIR / "schema.sql"
DOWNLOADS = Path.home() / "Downloads"

MARKETING_FILE_CANDIDATES = [
    DOWNLOADS / "DatabaseOrigimilkMarketing .xlsx",
    DOWNLOADS / "DatabaseOrigimilkMarketing.xlsx",
    DOWNLOADS / "Database_Marketing.xlsx",
]

FILES = {
    "production": DOWNLOADS / "Laporan Lapangan Produksi.xlsx",
    "attendance": DOWNLOADS / "Absen Karyawan.xlsx",
}

MARKETING_BRANCH_CODE = {
    "03c5f068": "bandung",
    "6403c6f8": "kbp",
    "fc4c9b62": "karawang",
}

ABSEN_BRANCH_CODE = {
    "a975e2d2": "bandung",
    "a2c8c8d8": "kbp",
}

SHIPPING_AREA_CODE = {
    "bdg": "bandung",
    "kbp": "kbp",
    "krw": "karawang",
}

DEPOSIT_PER_BOTTLE = Decimal("10000")

ADMIN_EMAIL = "admin@origimilk.local"
ADMIN_PASSWORD = "admin123"


# ---------------------------------------------------------------------------
# Utilitas parsing
# ---------------------------------------------------------------------------

def resolve_marketing_file() -> Path:
    for path in MARKETING_FILE_CANDIDATES:
        if path.exists():
            return path
    raise FileNotFoundError(
        "File marketing tidak ditemukan. Salah satu dari:\n"
        + "\n".join(f"  - {p}" for p in MARKETING_FILE_CANDIDATES)
    )


def sheet_rows(path: Path, sheet: str | int = 0) -> list[tuple]:
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    if isinstance(sheet, int):
        ws = wb.worksheets[sheet]
    else:
        ws = wb[sheet]
    rows = list(ws.iter_rows(values_only=True))
    wb.close()
    return rows


def row_to_dict(headers: list, row: tuple) -> dict:
    """Zip baris Excel ke dict; abaikan kolom tanpa nama header."""
    result: dict = {}
    for raw_header, value in zip(headers, row):
        key = to_str(raw_header)
        if not key:
            continue
        result[key] = value
    return result


def is_empty_row(row: tuple) -> bool:
    return not any(c is not None and str(c).strip() != "" for c in row)


def to_str(val) -> str | None:
    if val is None:
        return None
    s = str(val).strip()
    return s if s else None


def to_decimal(val) -> Decimal:
    if val is None or str(val).strip() == "":
        return Decimal("0")
    return Decimal(str(val))


def to_int(val, default: int = 0) -> int:
    if val is None or str(val).strip() == "":
        return default
    return int(float(val))


def to_date(val) -> date | None:
    if val is None:
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    return None


def parse_time_value(val) -> time | None:
    if val is None or str(val).strip() == "":
        return None
    if isinstance(val, time):
        return val
    if isinstance(val, datetime):
        # Excel kadang salah parse jam jadi tahun 1933/2006
        if val.year < 2000:
            return None
        return val.time()
    if isinstance(val, timedelta):
        total = int(val.total_seconds())
        h, rem = divmod(total, 3600)
        m, s = divmod(rem, 60)
        return time(h % 24, m, s)

    s = str(val).strip()
    # Format "12.46.45" atau "12:46:45"
    m = re.match(r"^(\d{1,2})[.:](\d{2})[.:](\d{2})$", s)
    if m:
        return time(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    m = re.match(r"^(\d{1,2}):(\d{2})$", s)
    if m:
        return time(int(m.group(1)), int(m.group(2)))
    return None


def parse_payment_status(val) -> str:
    s = (to_str(val) or "").lower()
    if s in ("lunas", "luna", "cash"):
        return "lunas"
    if "belum" in s:
        return "belum_bayar"
    return "lunas"


def parse_payment_method(val) -> str | None:
    s = (to_str(val) or "").lower()
    if s == "transfer":
        return "transfer"
    if s == "cash":
        return "cash"
    if s == "qris":
        return "qris"
    return None


def parse_delivery_status(val) -> str:
    s = (to_str(val) or "").lower()
    if s in ("delivered", "selesai"):
        return "delivered"
    if s == "shipped":
        return "shipped"
    if s == "assigned":
        return "assigned"
    # Format AppSheet baru: "Ordered" = belum dikirim
    if s in ("ordered", "pending", "order"):
        return "pending"
    return "pending"


def parse_order_prices(data: dict, qty_bottles: int) -> tuple[Decimal, Decimal, Decimal]:
    """
    Dukung dua format Excel:
    - Lama: milk_price + bottle_price
    - Baru (AppSheet): price (+ optional total_price, deposit terpisah tidak ada)
    """
    milk = to_decimal(data.get("milk_price"))
    deposit = to_decimal(data.get("bottle_price"))

    if milk == 0 and data.get("price") is not None:
        milk = to_decimal(data.get("price"))

    total = to_decimal(data.get("total_price"))
    if total == 0 and milk > 0:
        total = milk + deposit
    elif total > 0 and deposit == 0 and milk > 0:
        deposit = max(Decimal("0"), total - milk)
    elif total == 0:
        total = milk + deposit

    if milk == 0 and total > 0:
        milk = total

    # Jika masih nol, perkirakan dari tier produk
    if milk == 0 and qty_bottles > 0:
        tier = {1: Decimal("35000"), 2: Decimal("65000"), 3: Decimal("100000"), 5: Decimal("160000")}
        milk = tier.get(qty_bottles, Decimal("35000") * qty_bottles)
        total = milk + deposit

    return milk, deposit, total


def parse_churn(val) -> str:
    s = (to_str(val) or "").lower()
    return "churn" if s == "churn" else "active"


def parse_latlong(val) -> tuple[Decimal | None, Decimal | None]:
    s = to_str(val)
    if not s or "0.000000" in s:
        return None, None
    parts = [p.strip() for p in s.split(",")]
    if len(parts) != 2:
        return None, None
    try:
        return Decimal(parts[0]), Decimal(parts[1])
    except Exception:
        return None, None


def parse_phone(val) -> str | None:
    if val is None:
        return None
    if isinstance(val, float):
        return str(int(val))
    return to_str(val)


def infer_branch_from_name(name: str) -> str:
    upper = name.upper()
    if " - BDG" in upper or upper.endswith("BDG"):
        return "bandung"
    if " - KBP" in upper or "KBP" in upper:
        return "kbp"
    if " - KRW" in upper or "KARAWANG" in upper:
        return "karawang"
    return "bandung"


def parse_position(val: str) -> str:
    s = (val or "").lower()
    if "admin" in s:
        return "admin_cs"
    if "courier" in s or "kurir" in s:
        return "courier"
    if "produksi" in s or "production" in s:
        return "production"
    return "crew_store"


def parse_duration_to_interval(val) -> timedelta | None:
    if val is None:
        return None
    if isinstance(val, time):
        return timedelta(hours=val.hour, minutes=val.minute, seconds=val.second)
    if isinstance(val, timedelta) and val.days < 1:
        return val
    if isinstance(val, datetime) and val.year < 2000:
        # Excel salah parse durasi jadi datetime 1969
        return timedelta(hours=val.hour, minutes=val.minute, seconds=val.second)
    return None


# ---------------------------------------------------------------------------
# Legacy ID mapping
# ---------------------------------------------------------------------------

class IdMapper:
    def __init__(self, conn):
        self.conn = conn
        self.cache: dict[tuple[str, str], uuid.UUID] = {}

    def remember(self, table: str, legacy_id: str, new_id: uuid.UUID):
        legacy_id = str(legacy_id).strip()
        self.cache[(table, legacy_id)] = new_id
        with self.conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO legacy_id_mappings (table_name, legacy_id, new_id)
                VALUES (%s, %s, %s)
                ON CONFLICT (table_name, legacy_id) DO NOTHING
                """,
                (table, legacy_id, str(new_id)),
            )

    def get(self, table: str, legacy_id: str) -> uuid.UUID | None:
        legacy_id = str(legacy_id).strip()
        if (table, legacy_id) in self.cache:
            return self.cache[(table, legacy_id)]
        with self.conn.cursor() as cur:
            cur.execute(
                "SELECT new_id FROM legacy_id_mappings WHERE table_name=%s AND legacy_id=%s",
                (table, legacy_id),
            )
            row = cur.fetchone()
            if row:
                uid = uuid.UUID(str(row[0]))
                self.cache[(table, legacy_id)] = uid
                return uid
        return None


# ---------------------------------------------------------------------------
# Migrasi per modul
# ---------------------------------------------------------------------------

def load_branch_ids(conn) -> dict[str, uuid.UUID]:
    with conn.cursor() as cur:
        cur.execute("SELECT id, code FROM branches")
        return {row[1]: uuid.UUID(str(row[0])) for row in cur.fetchall()}


def migrate_suppliers(conn, mapper: IdMapper, stats: dict):
    rows = sheet_rows(FILES["production"], "Laporan Lapangan Produksi")
    headers = [to_str(h) for h in rows[0]]
    seen: set[str] = set()

    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = dict(zip(headers, row))
        name = to_str(data.get("Supplier"))
        if not name or name in seen:
            continue
        seen.add(name)

        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO suppliers (name) VALUES (%s)
                ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                RETURNING id
                """,
                (name,),
            )
            supplier_id = uuid.UUID(str(cur.fetchone()[0]))
        mapper.remember("suppliers", name, supplier_id)
        stats["suppliers"] += 1


def migrate_employees(conn, mapper: IdMapper, branch_ids: dict[str, uuid.UUID], stats: dict):
    rows = sheet_rows(FILES["attendance"], "Karyawan")
    headers = [to_str(h) for h in rows[0]]

    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = dict(zip(headers, row))
        legacy_id = to_str(data.get("karywan_id"))
        if not legacy_id:
            continue

        cabang_legacy = to_str(data.get("cabang_id"))
        branch_code = ABSEN_BRANCH_CODE.get(cabang_legacy or "", "bandung")
        branch_id = branch_ids[branch_code]

        new_id = uuid.uuid4()
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO employees (id, branch_id, full_name, phone, position, photo_url)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    str(new_id),
                    str(branch_id),
                    to_str(data.get("Nama")) or "Unknown",
                    parse_phone(data.get("phone_number")),
                    parse_position(to_str(data.get("posisi")) or ""),
                    to_str(data.get("photo")),
                ),
            )
        mapper.remember("employees", legacy_id, new_id)
        stats["employees"] += 1


def migrate_marketing_branches(conn, marketing_path: Path, branch_ids: dict[str, uuid.UUID], stats: dict):
    """Perbarui cabang & daftar legacy branch_id dari sheet branch."""
    try:
        rows = sheet_rows(marketing_path, "branch")
    except Exception:
        return

    headers = [to_str(h) for h in rows[0]]
    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = row_to_dict(headers, row)
        legacy_id = to_str(data.get("branch_id"))
        area = (to_str(data.get("branch_area")) or "").lower()
        if not legacy_id or not area:
            continue

        branch_code = area if area in branch_ids else MARKETING_BRANCH_CODE.get(legacy_id)
        if not branch_code or branch_code not in branch_ids:
            continue

        MARKETING_BRANCH_CODE[legacy_id] = branch_code
        lat, lng = parse_latlong(data.get("latlong"))
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE branches
                SET phone = COALESCE(%s, phone),
                    address = COALESCE(%s, address),
                    latitude = COALESCE(%s, latitude),
                    longitude = COALESCE(%s, longitude),
                    gmaps_link = COALESCE(%s, gmaps_link)
                WHERE code = %s
                """,
                (
                    parse_phone(data.get("phone_number")),
                    to_str(data.get("address")),
                    lat,
                    lng,
                    to_str(data.get("gmaps_link")),
                    branch_code,
                ),
            )
        stats["branches_updated"] += 1


def migrate_couriers(conn, mapper: IdMapper, branch_ids: dict[str, uuid.UUID], stats: dict, marketing_path: Path):
    # Infer cabang kurir dari order
    order_rows = sheet_rows(marketing_path, "orders")
    order_headers = [to_str(h) for h in order_rows[0]]
    courier_branch_votes: dict[str, Counter] = defaultdict(Counter)
    for row in order_rows[1:]:
        if is_empty_row(row):
            continue
        od = row_to_dict(order_headers, row)
        courier_legacy = to_str(od.get("courier_id"))
        bid = to_str(od.get("branch_id"))
        if courier_legacy and bid:
            code = MARKETING_BRANCH_CODE.get(bid, "bandung")
            courier_branch_votes[courier_legacy][code] += 1

    rows = sheet_rows(marketing_path, "courier")
    headers = [to_str(h) for h in rows[0]]

    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = row_to_dict(headers, row)
        legacy_id = to_str(data.get("courier_id"))
        if not legacy_id:
            continue

        if legacy_id in courier_branch_votes:
            branch_code = courier_branch_votes[legacy_id].most_common(1)[0][0]
        else:
            branch_code = "bandung"

        new_id = uuid.uuid4()
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO couriers (id, branch_id, name, phone)
                VALUES (%s, %s, %s, %s)
                """,
                (
                    str(new_id),
                    str(branch_ids[branch_code]),
                    to_str(data.get("courier_name")) or "Unknown",
                    parse_phone(data.get("phone_number")) or "",
                ),
            )
        mapper.remember("couriers", legacy_id, new_id)
        stats["couriers"] += 1


def migrate_customers(conn, mapper: IdMapper, branch_ids: dict[str, uuid.UUID], stats: dict, marketing_path: Path):
    # Tentukan branch dominan per customer dari orders
    order_rows = sheet_rows(marketing_path, "orders")
    order_headers = [to_str(h) for h in order_rows[0]]
    customer_branch_votes: dict[str, Counter] = defaultdict(Counter)

    for row in order_rows[1:]:
        if is_empty_row(row):
            continue
        od = row_to_dict(order_headers, row)
        cid = to_str(od.get("customer_id"))
        bid = to_str(od.get("branch_id"))
        if cid and bid:
            code = MARKETING_BRANCH_CODE.get(bid, "bandung")
            customer_branch_votes[cid][code] += 1

    rows = sheet_rows(marketing_path, "customers")
    headers = [to_str(h) for h in rows[0]]

    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = row_to_dict(headers, row)
        legacy_id = to_str(data.get("customer_id"))
        if not legacy_id:
            continue

        name = to_str(data.get("name")) or "Unknown"
        if legacy_id in customer_branch_votes:
            branch_code = customer_branch_votes[legacy_id].most_common(1)[0][0]
        else:
            branch_code = infer_branch_from_name(name)

        lat, lng = parse_latlong(data.get("latlong"))
        new_id = uuid.uuid4()

        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO customers (
                    id, branch_id, name, phone, address,
                    latitude, longitude, gmaps_link,
                    bottles_ordered_total, bottles_on_customer, bottle_deposit_count,
                    churn_status, last_order_at, created_at
                ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                """,
                (
                    str(new_id),
                    str(branch_ids[branch_code]),
                    name,
                    parse_phone(data.get("phone_number")) or "",
                    to_str(data.get("address")) or "",
                    lat,
                    lng,
                    to_str(data.get("gmaps_link")),
                    to_int(data.get("botol_ordered")),
                    to_int(data.get("botol_on_cust")),
                    to_int(data.get("botol_deposit"), 0),
                    parse_churn(data.get("status_churn")),
                    data.get("last_order") if isinstance(data.get("last_order"), datetime) else None,
                    data.get("created_at") if isinstance(data.get("created_at"), datetime) else datetime.now(),
                ),
            )
        mapper.remember("customers", legacy_id, new_id)
        stats["customers"] += 1


def migrate_orders(conn, mapper: IdMapper, branch_ids: dict[str, uuid.UUID], stats: dict, marketing_path: Path):
    rows = sheet_rows(marketing_path, "orders")
    headers = [to_str(h) for h in rows[0]]

    # Map product by qty
    product_by_qty: dict[int, uuid.UUID] = {}
    with conn.cursor() as cur:
        cur.execute("SELECT id, qty_bottles FROM products")
        for pid, qty in cur.fetchall():
            product_by_qty[int(qty)] = uuid.UUID(str(pid))

    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = row_to_dict(headers, row)
        legacy_id = to_str(data.get("order_id"))
        if not legacy_id:
            continue

        customer_legacy = to_str(data.get("customer_id"))
        customer_id = mapper.get("customers", customer_legacy) if customer_legacy else None
        if not customer_id:
            stats["orders_skipped"] += 1
            continue

        branch_legacy = to_str(data.get("branch_id")) or ""
        branch_code = MARKETING_BRANCH_CODE.get(branch_legacy, "bandung")
        branch_id = branch_ids[branch_code]

        courier_legacy = to_str(data.get("courier_id"))
        courier_id = mapper.get("couriers", courier_legacy) if courier_legacy else None

        qty = to_int(data.get("qty_botol"), 1)
        product_id = product_by_qty.get(qty)

        milk_price, bottle_deposit, total_price = parse_order_prices(data, qty)

        new_id = uuid.uuid4()
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO orders (
                    id, order_number, customer_id, branch_id, courier_id, product_id,
                    qty_bottles, milk_price, bottle_deposit, total_price,
                    payment_status, payment_method, order_channel,
                    order_date, shipping_date, delivered_at, delivery_status,
                    route_number, bottles_returned
                ) VALUES (
                    %s,%s,%s,%s,%s,%s,
                    %s,%s,%s,%s,
                    %s,%s,%s,
                    %s,%s,%s,%s,
                    %s,%s
                )
                """,
                (
                    str(new_id),
                    legacy_id,
                    str(customer_id),
                    str(branch_id),
                    str(courier_id) if courier_id else None,
                    str(product_id) if product_id else None,
                    qty,
                    milk_price,
                    bottle_deposit,
                    total_price,
                    parse_payment_status(data.get("payment_status")),
                    parse_payment_method(data.get("payment_method")),
                    "whatsapp",
                    to_date(data.get("order_date")) or date.today(),
                    to_date(data.get("shipping_date")),
                    parse_time_value(data.get("delivery_time")),
                    parse_delivery_status(data.get("delivery_status")),
                    to_int(data.get("rute_shipping")) if data.get("rute_shipping") else None,
                    to_int(data.get("botol_taken")),
                ),
            )

            photo = to_str(data.get("Photo") or data.get("photo"))
            if photo:
                cur.execute(
                    "INSERT INTO order_photos (order_id, photo_url) VALUES (%s, %s)",
                    (str(new_id), photo),
                )

        mapper.remember("orders", legacy_id, new_id)
        stats["orders"] += 1


def migrate_production(conn, mapper: IdMapper, branch_ids: dict[str, uuid.UUID], stats: dict):
    # --- Batch dari pasteurisasi (1 per batch) ---
    pasteur_rows = sheet_rows(FILES["production"], "Waktu Pasteurisasi")
    pasteur_headers = [to_str(h) for h in pasteur_rows[0]]
    batch_ids: dict[str, uuid.UUID] = {}

    for row in pasteur_rows[1:]:
        if is_empty_row(row):
            continue
        data = dict(zip(pasteur_headers, row))
        batch_code = to_str(data.get("Batch"))
        if not batch_code:
            continue

        batch_id = uuid.uuid4()
        prod_date = to_date(data.get("Tanggal")) or date.today()

        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO production_batches (id, batch_code, production_date, status)
                VALUES (%s, %s, %s, 'closed')
                """,
                (str(batch_id), batch_code, prod_date),
            )

            started = parse_time_value(data.get("Waktu Mulai"))
            finished = parse_time_value(data.get("Waktu Selesai"))
            if started and finished:
                thaw_raw = data.get("Suhu Waktu Thawing")
                thaw_min = None
                if isinstance(thaw_raw, (int, float)):
                    thaw_min = int(thaw_raw)
                elif to_str(thaw_raw) and "menit" in to_str(thaw_raw).lower():
                    m = re.search(r"(\d+)", to_str(thaw_raw))
                    thaw_min = int(m.group(1)) if m else None

                cur.execute(
                    """
                    INSERT INTO pasteurization_records (
                        batch_id, started_at, finished_at, heating_temperature,
                        thawing_minutes, total_bottles_output, milk_shrinkage_liters,
                        bottle_condition, dirty_bottles, rejected_bottles,
                        steril_ready_bottles, notes
                    ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                    """,
                    (
                        str(batch_id),
                        started,
                        finished,
                        to_decimal(data.get("Suhu Pemanasan")) or Decimal("80"),
                        thaw_min,
                        to_int(data.get("Total Botol")),
                        to_decimal(data.get("Susu Susut")),
                        to_str(data.get("Kondisi Botol Kaca")) or "baik",
                        to_int(data.get("Botol Kotor")),
                        to_int(data.get("Botol Pecah/Reject")),
                        to_int(data.get("Botol Steril Ready")),
                        to_str(data.get("Catatan")),
                    ),
                )

        batch_ids[batch_code] = batch_id
        mapper.remember("production_batches", batch_code, batch_id)
        stats["batches"] += 1

    # --- Penerimaan susu ---
    receipt_rows = sheet_rows(FILES["production"], "Laporan Lapangan Produksi")
    receipt_headers = [to_str(h) for h in receipt_rows[0]]

    for row in receipt_rows[1:]:
        if is_empty_row(row):
            continue
        data = dict(zip(receipt_headers, row))
        batch_code = to_str(data.get("BATCH"))
        if not batch_code:
            continue

        batch_id = batch_ids.get(batch_code)
        if not batch_id:
            batch_id = uuid.uuid4()
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO production_batches (id, batch_code, production_date, status)
                    VALUES (%s, %s, %s, 'receiving')
                    ON CONFLICT (batch_code) DO NOTHING
                    """,
                    (str(batch_id), batch_code, to_date(data.get("TANGGAL")) or date.today()),
                )
            batch_ids[batch_code] = batch_id
            mapper.remember("production_batches", batch_code, batch_id)

        supplier_name = to_str(data.get("Supplier"))
        supplier_id = mapper.get("suppliers", supplier_name) if supplier_name else None
        if not supplier_id and supplier_name:
            continue

        arrival_time = parse_time_value(data.get("Waktu kedatagan")) or time(0, 0)
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO milk_receipts (
                    batch_id, supplier_id, volume_liters, arrival_time,
                    arrival_temperature, alcohol_test, lactoscan_test
                ) VALUES (%s,%s,%s,%s,%s,%s,%s)
                """,
                (
                    str(batch_id),
                    str(supplier_id),
                    to_decimal(data.get("Total Susu")),
                    arrival_time,
                    to_decimal(data.get("Suhu kedatangan")) if data.get("Suhu kedatangan") else None,
                    to_decimal(data.get("Uji Alkohol")),
                    to_decimal(data.get("Uji Lactoscan")),
                ),
            )
        stats["milk_receipts"] += 1

    # --- Shipping produksi ---
    ship_rows = sheet_rows(FILES["production"], "Laporan Shipping")
    ship_headers = [to_str(h) for h in ship_rows[0]]

    for row in ship_rows[1:]:
        if is_empty_row(row):
            continue
        data = dict(zip(ship_headers, row))
        ship_date = to_date(data.get("Tanggal"))
        if not ship_date:
            continue

        # Cari batch by tanggal (terdekat)
        batch_code = None
        batch_id = None
        for code, bid in batch_ids.items():
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT production_date FROM production_batches WHERE id=%s",
                    (str(bid),),
                )
                bd = cur.fetchone()
                if bd and bd[0] == ship_date:
                    batch_code = code
                    batch_id = bid
                    break

        if not batch_id:
            # Buat batch placeholder jika shipping tanpa pasteurisasi
            batch_code = f"BATCH-SHIP-{ship_date.strftime('%d%m%y')}"
            batch_id = uuid.uuid4()
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO production_batches (id, batch_code, production_date, status)
                    VALUES (%s, %s, %s, 'shipped')
                    ON CONFLICT (batch_code) DO NOTHING
                    """,
                    (str(batch_id), batch_code, ship_date),
                )
            batch_ids[batch_code] = batch_id

        area_raw = (to_str(data.get("AREA")) or "bandung").lower()
        branch_code = SHIPPING_AREA_CODE.get(area_raw, "bandung")
        branch_id = branch_ids.get(branch_code, branch_ids["bandung"])

        supir_kenek = to_str(data.get("Supir/Kenek")) or ""
        driver, assistant = supir_kenek, None
        if "/" in supir_kenek:
            parts = [p.strip() for p in supir_kenek.split("/", 1)]
            driver, assistant = parts[0], parts[1]

        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO production_shipments (
                    batch_id, branch_id, shipment_date,
                    driver_name, assistant_name,
                    departed_at, arrived_at,
                    box_temp_departure, box_temp_arrival,
                    bottles_filled, empty_bottles_brought, received_by
                ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
                """,
                (
                    str(batch_id),
                    str(branch_id),
                    ship_date,
                    driver,
                    assistant,
                    parse_time_value(data.get("Waktu Berangkat")),
                    parse_time_value(data.get("Waktu Tiba:")),
                    to_decimal(data.get("Suhu Box Saat Berangkat")) if data.get("Suhu Box Saat Berangkat") else None,
                    to_decimal(data.get("Suhu Box Saat Tiba")) if data.get("Suhu Box Saat Tiba") else None,
                    to_int(data.get("Jumlah Botol Isi Diterima")),
                    to_int(data.get("Jumlah Botol Kosong Dibawa")),
                    to_str(data.get("Nama Penerima")),
                ),
            )
        stats["production_shipments"] += 1


def migrate_attendances(conn, mapper: IdMapper, stats: dict):
    rows = sheet_rows(FILES["attendance"], "Absensi")
    headers = [to_str(h) for h in rows[0]]

    for row in rows[1:]:
        if is_empty_row(row):
            continue
        data = dict(zip(headers, row))
        legacy_emp = to_str(data.get("karyawan_id"))
        employee_id = mapper.get("employees", legacy_emp) if legacy_emp else None
        if not employee_id:
            stats["attendances_skipped"] += 1
            continue

        att_date = to_date(data.get("tanggal"))
        clock_in = parse_time_value(data.get("waktu_masuk"))
        if not att_date or not clock_in:
            stats["attendances_skipped"] += 1
            continue

        clock_out = parse_time_value(data.get("waktu_keluar"))
        if clock_out and clock_out < clock_in:
            clock_out = None
        lat, lng = parse_latlong(data.get("latlog"))

        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO attendances (
                    employee_id, attendance_date, clock_in, clock_out,
                    latitude, longitude, activity,
                    photo_in_url, photo_out_url
                ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
                ON CONFLICT (employee_id, attendance_date) DO NOTHING
                """,
                (
                    str(employee_id),
                    att_date,
                    clock_in,
                    clock_out,
                    lat,
                    lng,
                    to_str(data.get("Kegiatan")),
                    to_str(data.get("bukti_photo_masuk")),
                    to_str(data.get("bukit_photo_keluar")),
                ),
            )
        stats["attendances"] += 1


def register_branch_legacy_ids(conn, branch_ids: dict[str, uuid.UUID]):
    mapper_entries = []
    for legacy, code in {**MARKETING_BRANCH_CODE, **ABSEN_BRANCH_CODE}.items():
        mapper_entries.append(("branches", legacy, str(branch_ids[code])))

    with conn.cursor() as cur:
        for table, legacy, new_id in mapper_entries:
            cur.execute(
                """
                INSERT INTO legacy_id_mappings (table_name, legacy_id, new_id)
                VALUES (%s, %s, %s)
                ON CONFLICT (table_name, legacy_id) DO NOTHING
                """,
                (table, legacy, new_id),
            )


def reset_database(conn):
    with conn.cursor() as cur:
        cur.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        cur.execute('CREATE EXTENSION IF NOT EXISTS "pgcrypto";')


def apply_schema(conn):
    sql = SCHEMA_FILE.read_text(encoding="utf-8")
    with conn.cursor() as cur:
        cur.execute(sql)


def seed_admin_user(conn):
    """Buat akun admin default untuk testing."""
    with conn.cursor() as cur:
        cur.execute("SELECT id FROM users WHERE email = %s", (ADMIN_EMAIL,))
        if cur.fetchone():
            print(f"Admin sudah ada: {ADMIN_EMAIL}")
            return

        password_hash = bcrypt.hashpw(ADMIN_PASSWORD.encode(), bcrypt.gensalt()).decode()
        cur.execute(
            """
            INSERT INTO users (id, email, password_hash, full_name, role, is_active, created_at, updated_at)
            VALUES (gen_random_uuid(), %s, %s, %s, 'admin', TRUE, NOW(), NOW())
            """,
            (ADMIN_EMAIL, password_hash, "Admin Seraya"),
        )
        print("Admin user dibuat:")
        print(f"  Email   : {ADMIN_EMAIL}")
        print(f"  Password: {ADMIN_PASSWORD}")


def verify_files(marketing_only: bool = False) -> Path:
    marketing_path = resolve_marketing_file()
    print(f"Marketing: {marketing_path}")

    if marketing_only:
        return marketing_path

    missing = [k for k, p in FILES.items() if not p.exists()]
    if missing:
        print("File opsional tidak ditemukan (modul akan dilewati):")
        for k in missing:
            print(f"  - {FILES[k]}")
    return marketing_path


def main():
    marketing_only = "--marketing-only" in sys.argv
    marketing_path = verify_files(marketing_only=marketing_only)

    print("Menghubungkan ke PostgreSQL...")
    conn = psycopg2.connect(DB_URL)
    conn.autocommit = False

    try:
        print("Mereset & menerapkan schema...")
        reset_database(conn)
        apply_schema(conn)
        conn.commit()

        branch_ids = load_branch_ids(conn)
        register_branch_legacy_ids(conn, branch_ids)
        conn.commit()

        mapper = IdMapper(conn)
        stats: dict[str, int] = defaultdict(int)

        print("Migrasi branch (marketing)...")
        migrate_marketing_branches(conn, marketing_path, branch_ids, stats)
        register_branch_legacy_ids(conn, branch_ids)
        conn.commit()

        print("Migrasi couriers...")
        migrate_couriers(conn, mapper, branch_ids, stats, marketing_path)
        conn.commit()

        print("Migrasi customers...")
        migrate_customers(conn, mapper, branch_ids, stats, marketing_path)
        conn.commit()

        print("Migrasi orders...")
        migrate_orders(conn, mapper, branch_ids, stats, marketing_path)
        conn.commit()

        if not marketing_only and FILES["production"].exists():
            print("Migrasi suppliers...")
            migrate_suppliers(conn, mapper, stats)
            conn.commit()

            print("Migrasi production...")
            migrate_production(conn, mapper, branch_ids, stats)
            conn.commit()
        else:
            print("Lewati produksi (file tidak ada atau --marketing-only).")

        if not marketing_only and FILES["attendance"].exists():
            print("Migrasi employees...")
            migrate_employees(conn, mapper, branch_ids, stats)
            conn.commit()

            print("Migrasi attendances...")
            migrate_attendances(conn, mapper, stats)
            conn.commit()
        else:
            print("Lewati absensi (file tidak ada atau --marketing-only).")

        print("Seed admin user...")
        seed_admin_user(conn)
        conn.commit()

        print("\n=== Migrasi Selesai ===")
        for key in sorted(stats):
            print(f"  {key}: {stats[key]}")

        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT 'branches' t, COUNT(*) FROM branches
                UNION ALL SELECT 'customers', COUNT(*) FROM customers
                UNION ALL SELECT 'orders', COUNT(*) FROM orders
                UNION ALL SELECT 'couriers', COUNT(*) FROM couriers
                UNION ALL SELECT 'employees', COUNT(*) FROM employees
                UNION ALL SELECT 'attendances', COUNT(*) FROM attendances
                UNION ALL SELECT 'suppliers', COUNT(*) FROM suppliers
                UNION ALL SELECT 'production_batches', COUNT(*) FROM production_batches
                UNION ALL SELECT 'milk_receipts', COUNT(*) FROM milk_receipts
                UNION ALL SELECT 'production_shipments', COUNT(*) FROM production_shipments
                UNION ALL SELECT 'order_photos', COUNT(*) FROM order_photos
                ORDER BY t
                """
            )
            print("\nVerifikasi database:")
            for table, count in cur.fetchall():
                print(f"  {table}: {count}")

    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()

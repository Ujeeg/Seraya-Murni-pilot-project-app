"""Seed data dummy untuk testing aplikasi admin."""

from __future__ import annotations

from datetime import UTC, date, datetime, time
from decimal import Decimal
from uuid import uuid4

from sqlalchemy import delete, select, text

from app.auth.password import hash_password
from app.database import SessionLocal
from app.models.entities import Branch, Courier, Customer, Order, User
from app.models.enums import (
    ChurnStatus,
    DeliveryStatus,
    OrderChannel,
    PaymentMethod,
    PaymentStatus,
    UserRole,
)
from app.services.orders import create_order

ADMIN_EMAIL = "admin@origimilk.local"
ADMIN_PASSWORD = "admin123"

COURIERS = [
    ("bandung", "Dzaki", "08987889823"),
    ("bandung", "Rizki", "081234567801"),
    ("kbp", "Ahmad", "081234567802"),
    ("kbp", "Budi", "081234567803"),
    ("karawang", "Eko", "081234567804"),
]

CUSTOMERS = [
    # bandung — dengan GPS untuk pending map
    ("bandung", "Fajar", "085157961196", "Jl. Tundungsari No.73A, Andir, Bandung", -6.908557, 107.577085, 2),
    ("bandung", "Rasyad", "08111222333", "Jl. Kalijati Indah Utara I No.3, Antapani, Bandung", -6.914521, 107.658432, 1),
    ("bandung", "Rara", "08122333444", "Jl. Terusan Babakan Jeruk 1 No.109, Bandung", -6.901234, 107.601234, 0),
    ("bandung", "Glen", "08133444555", "Jl. Dr. Setiabudi No.326, Cidadap, Bandung", -6.873456, 107.598765, 3),
    ("bandung", "Caca Canggih", "08144555666", "Jl. Dederuk No.23, Sadang Serang, Bandung", -6.895678, 107.612345, 1),
    ("bandung", "Dadi Rosma", "08155666777", "Jl. Pasirkaliki No.100, Bandung", None, None, 0),
    # kbp
    ("kbp", "Yuli", "08211222333", "Jl. Parahyangan Raya Kav.3, Padalarang", -6.868250, 107.464451, 2),
    ("kbp", "Eriska", "08222333444", "Perumahan KBP Blok A12, Padalarang", -6.870123, 107.470234, 0),
    ("kbp", "Ibu Enden", "08233444555", "Jl. Raya Padalarang No.45", -6.865432, 107.458901, 1),
    # karawang
    ("karawang", "Bapak Hartono", "08311222333", "Perumahan Karawang Indah Blok C5", None, None, 0),
    ("karawang", "Siti Aminah", "08322333444", "Jl. Suroto No.12, Karawang", None, None, 2),
]

# (branch, customer_idx, qty, courier_idx|None, delivery, payment, payment_method)
ORDERS_TODAY = [
    ("bandung", 0, 2, 0, DeliveryStatus.pending, PaymentStatus.belum_bayar, None),
    ("bandung", 1, 1, 0, DeliveryStatus.shipped, PaymentStatus.belum_bayar, None),
    ("bandung", 2, 3, 1, DeliveryStatus.pending, PaymentStatus.belum_bayar, None),
    ("bandung", 3, 2, 1, DeliveryStatus.delivered, PaymentStatus.lunas, PaymentMethod.cash),
    ("bandung", 4, 1, None, DeliveryStatus.pending, PaymentStatus.belum_bayar, None),
    ("kbp", 0, 2, 2, DeliveryStatus.shipped, PaymentStatus.belum_bayar, None),
    ("kbp", 1, 1, 2, DeliveryStatus.shipped, PaymentStatus.lunas, PaymentMethod.transfer),
    ("kbp", 2, 2, 3, DeliveryStatus.delivered, PaymentStatus.lunas, PaymentMethod.cash),
    ("karawang", 0, 1, 4, DeliveryStatus.pending, PaymentStatus.belum_bayar, None),
    ("karawang", 1, 2, 4, DeliveryStatus.pending, PaymentStatus.belum_bayar, None),
]


def clear_operational_data(db):
    db.execute(delete(Order))
    db.execute(delete(Courier))
    db.execute(delete(Customer))
    db.flush()


def ensure_admin(db):
    admin = db.scalar(select(User).where(User.email == ADMIN_EMAIL))
    if admin:
        return
    db.add(
        User(
            id=uuid4(),
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            full_name="Admin Seraya",
            role=UserRole.admin,
            is_active=True,
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
        )
    )


def load_branches(db) -> dict[str, Branch]:
    branches = db.scalars(select(Branch)).all()
    return {b.code.value: b for b in branches}


def seed_couriers(db, branches: dict[str, Branch]) -> dict[str, list[Courier]]:
    by_branch: dict[str, list[Courier]] = {code: [] for code in branches}
    now = datetime.now(UTC)
    for code, name, phone in COURIERS:
        branch = branches[code]
        c = Courier(
            id=uuid4(),
            branch_id=branch.id,
            name=name,
            phone=phone,
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        db.add(c)
        by_branch[code].append(c)
    db.flush()
    return by_branch


def seed_customers(db, branches: dict[str, Branch]) -> dict[str, list[Customer]]:
    by_branch: dict[str, list[Customer]] = {code: [] for code in branches}
    now = datetime.now(UTC)
    for code, name, phone, address, lat, lng, bottles_on in CUSTOMERS:
        branch = branches[code]
        gmaps = None
        if lat and lng:
            gmaps = f"https://www.google.com/maps?q={lat},{lng}"
        c = Customer(
            id=uuid4(),
            branch_id=branch.id,
            name=name,
            phone=phone,
            address=address,
            latitude=Decimal(str(lat)) if lat else None,
            longitude=Decimal(str(lng)) if lng else None,
            gmaps_link=gmaps,
            bottles_on_customer=bottles_on,
            bottles_ordered_total=bottles_on + 2,
            churn_status=ChurnStatus.active,
            last_order_at=now,
            created_at=now,
            updated_at=now,
        )
        db.add(c)
        by_branch[code].append(c)
    db.flush()
    return by_branch


def seed_orders(db, branches, customers_by_branch, couriers_by_branch):
    today = date.today()
    global_couriers = [c for cs in couriers_by_branch.values() for c in cs]

    for branch_code, cust_idx, qty, courier_global_idx, delivery, payment, pay_method in ORDERS_TODAY:
        branch = branches[branch_code]
        customer = customers_by_branch[branch_code][cust_idx]
        courier_id = None
        if courier_global_idx is not None:
            courier_id = global_couriers[courier_global_idx].id

        order = create_order(
            db,
            {
                "customer_id": customer.id,
                "branch_id": branch.id,
                "qty_bottles": qty,
                "courier_id": courier_id,
                "shipping_date": today,
                "order_channel": OrderChannel.whatsapp,
            },
        )
        order.delivery_status = delivery
        order.payment_status = payment
        order.payment_method = pay_method
        if delivery == DeliveryStatus.delivered:
            order.delivered_at = time(11, 30)
        order.route_number = (cust_idx % 3) + 1
        if delivery in (DeliveryStatus.delivered, DeliveryStatus.shipped):
            order.bottles_returned = min(customer.bottles_on_customer, qty)

    db.flush()


def main():
    db = SessionLocal()
    try:
        print("Membersihkan data operasional...")
        clear_operational_data(db)
        ensure_admin(db)
        db.commit()

        branches = load_branches(db)
        print("Menambah kurir dummy...")
        couriers = seed_couriers(db, branches)
        print("Menambah customer dummy...")
        customers = seed_customers(db, branches)
        print("Menambah order dummy (hari ini)...")
        seed_orders(db, branches, customers, couriers)
        db.commit()

        stats = db.execute(
            text(
                """
                SELECT 'customers' t, COUNT(*)::int FROM customers
                UNION ALL SELECT 'couriers', COUNT(*)::int FROM couriers
                UNION ALL SELECT 'orders', COUNT(*)::int FROM orders
                UNION ALL SELECT 'orders_hari_ini', COUNT(*)::int FROM orders WHERE shipping_date = CURRENT_DATE
                UNION ALL SELECT 'belum_bayar', COUNT(*)::int FROM orders WHERE payment_status = 'belum_bayar'
                ORDER BY t
                """
            )
        ).all()
        print("\n=== Seed dummy selesai ===")
        for row in stats:
            print(f"  {row[0]}: {row[1]}")
        print(f"\nLogin: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()

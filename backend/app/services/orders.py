from datetime import UTC, date, datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.entities import Courier, Customer, Order, Product
from app.models.enums import DeliveryStatus

DEPOSIT_PER_BOTTLE = Decimal("10000")
PRICE_ONE_BOTTLE = Decimal("38000")
PRICE_TWO_BOTTLES = Decimal("74000")


def calculate_milk_price(qty_bottles: int) -> Decimal:
    """1 botol=38rb, 2 botol=74rb, 3=74+38, 4=74+74, dst."""
    pairs = qty_bottles // 2
    singles = qty_bottles % 2
    return pairs * PRICE_TWO_BOTTLES + singles * PRICE_ONE_BOTTLE


def get_product_for_qty(db: Session, qty_bottles: int) -> Product | None:
    return db.scalar(
        select(Product).where(Product.qty_bottles == qty_bottles, Product.is_active.is_(True))
    )


def calculate_deposit_bottles(qty_bottles: int, bottles_on_customer: int = 0) -> int:
    """Deposit hanya untuk botol baru (mirip tabung LPG)."""
    return max(0, qty_bottles - max(0, bottles_on_customer))


def calculate_bottle_deposit(
    qty_bottles: int,
    bottles_on_customer: int = 0,
    bottle_deposit: Decimal | None = None,
) -> Decimal:
    if bottle_deposit is not None:
        return bottle_deposit
    deposit_bottles = calculate_deposit_bottles(qty_bottles, bottles_on_customer)
    return DEPOSIT_PER_BOTTLE * deposit_bottles


def calculate_order_prices(
    qty_bottles: int,
    _product: Product | None = None,
    *,
    bottles_on_customer: int = 0,
    bottle_deposit: Decimal | None = None,
) -> tuple[Decimal, Decimal, Decimal]:
    milk_price = calculate_milk_price(qty_bottles)
    deposit = calculate_bottle_deposit(qty_bottles, bottles_on_customer, bottle_deposit)
    total_price = milk_price + deposit
    return milk_price, deposit, total_price


def generate_order_number(db: Session, shipping_date: date) -> str:
    prefix = shipping_date.strftime("%y%m%d")
    count = db.scalar(
        select(func.count()).select_from(Order).where(Order.shipping_date == shipping_date)
    ) or 0
    return f"OR{prefix}{count + 1:04d}"


def create_order(db: Session, data: dict) -> Order:
    product = None
    if data.get("product_id"):
        product = db.get(Product, data["product_id"])
    elif data.get("qty_bottles"):
        product = get_product_for_qty(db, data["qty_bottles"])

    qty = data["qty_bottles"]
    customer = db.get(Customer, data["customer_id"])
    bottles_on = (customer.bottles_on_customer or 0) if customer else 0
    deposit_override = data.get("bottle_deposit")
    if deposit_override is not None:
        deposit_override = Decimal(str(deposit_override))
    milk_price, bottle_deposit, total_price = calculate_order_prices(
        qty,
        product,
        bottles_on_customer=bottles_on,
        bottle_deposit=deposit_override,
    )
    shipping_date = data.get("shipping_date") or date.today()

    order = Order(
        id=uuid4(),
        order_number=generate_order_number(db, shipping_date),
        customer_id=data["customer_id"],
        branch_id=data["branch_id"],
        courier_id=data.get("courier_id"),
        product_id=product.id if product else data.get("product_id"),
        qty_bottles=qty,
        milk_price=milk_price,
        bottle_deposit=bottle_deposit,
        total_price=total_price,
        order_channel=data.get("order_channel"),
        order_date=date.today(),
        shipping_date=shipping_date,
        delivery_status=DeliveryStatus.assigned if data.get("courier_id") else DeliveryStatus.pending,
        notes=data.get("notes"),
        created_at=datetime.now(UTC),
        updated_at=datetime.now(UTC),
    )
    db.add(order)

    if customer:
        customer.bottles_ordered_total = (customer.bottles_ordered_total or 0) + qty
        customer.last_order_at = datetime.now(UTC)
        customer.updated_at = datetime.now(UTC)

    db.flush()
    return order


def order_query_with_relations():
    return select(Order).options(
        joinedload(Order.customer).joinedload(Customer.branch),
        joinedload(Order.branch),
        joinedload(Order.courier).joinedload(Courier.branch),
        joinedload(Order.product),
    )

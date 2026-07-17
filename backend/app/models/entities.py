import uuid
from datetime import date, datetime, time
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    Time,
    func,
)
from sqlalchemy.dialects.postgresql import ENUM, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import (
    BranchCode,
    ChurnStatus,
    DeliveryStatus,
    OrderChannel,
    PaymentMethod,
    PaymentStatus,
    UserRole,
)

payment_status_enum = ENUM(PaymentStatus, name="payment_status", create_type=False)
payment_method_enum = ENUM(PaymentMethod, name="payment_method", create_type=False)
order_channel_enum = ENUM(OrderChannel, name="order_channel", create_type=False)
delivery_status_enum = ENUM(DeliveryStatus, name="delivery_status", create_type=False)
branch_code_enum = ENUM(BranchCode, name="branch_code", create_type=False)
user_role_enum = ENUM(UserRole, name="user_role", create_type=False)
churn_status_enum = ENUM(ChurnStatus, name="churn_status", create_type=False)


class Branch(Base):
    __tablename__ = "branches"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    code: Mapped[BranchCode] = mapped_column(branch_code_enum, nullable=False)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20))
    address: Mapped[str | None] = mapped_column(Text)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    gmaps_link: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    email: Mapped[str | None] = mapped_column(String(255), unique=True)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    role: Mapped[UserRole] = mapped_column(user_role_enum, nullable=False)
    branch_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("branches.id"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    branch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("branches.id"))
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7))
    gmaps_link: Mapped[str | None] = mapped_column(Text)
    bottles_ordered_total: Mapped[int] = mapped_column(Integer, default=0)
    bottles_on_customer: Mapped[int] = mapped_column(Integer, default=0)
    bottle_deposit_count: Mapped[int] = mapped_column(Integer, default=0)
    churn_status: Mapped[ChurnStatus] = mapped_column(churn_status_enum, default=ChurnStatus.active)
    last_order_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    branch: Mapped["Branch"] = relationship("Branch")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    qty_bottles: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    milk_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Courier(Base):
    __tablename__ = "couriers"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    employee_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    branch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("branches.id"))
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    branch: Mapped["Branch"] = relationship("Branch")


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    order_number: Mapped[str | None] = mapped_column(String(20), unique=True)
    customer_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("customers.id"))
    branch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("branches.id"))
    courier_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("couriers.id"))
    product_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("products.id"))

    qty_bottles: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    milk_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)
    bottle_deposit: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)
    total_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)

    payment_status: Mapped[PaymentStatus] = mapped_column(payment_status_enum, default=PaymentStatus.belum_bayar)
    payment_method: Mapped[PaymentMethod | None] = mapped_column(payment_method_enum)
    order_channel: Mapped[OrderChannel] = mapped_column(order_channel_enum, default=OrderChannel.whatsapp)

    order_date: Mapped[date] = mapped_column(Date, nullable=False)
    shipping_date: Mapped[date | None] = mapped_column(Date)
    delivered_at: Mapped[time | None] = mapped_column(Time)
    delivery_status: Mapped[DeliveryStatus] = mapped_column(delivery_status_enum, default=DeliveryStatus.pending)

    route_number: Mapped[int | None] = mapped_column(SmallInteger)
    bottles_returned: Mapped[int] = mapped_column(SmallInteger, default=0)
    notes: Mapped[str | None] = mapped_column(Text)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    customer: Mapped["Customer"] = relationship("Customer")
    branch: Mapped["Branch"] = relationship("Branch")
    courier: Mapped["Courier | None"] = relationship("Courier")
    product: Mapped["Product | None"] = relationship("Product")


class BottleStock(Base):
    __tablename__ = "bottle_stock"

    branch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("branches.id"), primary_key=True)
    filled_bottles: Mapped[int] = mapped_column(Integer, default=0)
    empty_bottles: Mapped[int] = mapped_column(Integer, default=0)
    dirty_bottles: Mapped[int] = mapped_column(Integer, default=0)
    steril_ready: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    branch: Mapped["Branch"] = relationship("Branch")


class BottleMovement(Base):
    __tablename__ = "bottle_movements"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True)
    branch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("branches.id"))
    movement_type: Mapped[str] = mapped_column(String(30), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    batch_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True))
    order_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("orders.id"))
    notes: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    branch: Mapped["Branch"] = relationship("Branch")
    order: Mapped["Order | None"] = relationship("Order")

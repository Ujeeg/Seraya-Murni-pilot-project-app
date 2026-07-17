from datetime import date, datetime, time
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import (
    BottleMovementType,
    BranchCode,
    ChurnStatus,
    DeliveryStatus,
    OrderChannel,
    PaymentMethod,
    PaymentStatus,
    UserRole,
)


class MessageOut(BaseModel):
    message: str


class BranchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    code: BranchCode
    name: str
    phone: str | None = None
    address: str | None = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    qty_bottles: int
    milk_price: Decimal
    is_active: bool


class CourierOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    branch_id: UUID
    name: str
    phone: str
    is_active: bool
    branch: BranchOut | None = None


class CourierCreate(BaseModel):
    branch_id: UUID
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=8, max_length=20)


class CustomerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    branch_id: UUID
    name: str
    phone: str
    address: str
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    gmaps_link: str | None = None
    bottles_on_customer: int
    churn_status: ChurnStatus
    last_order_at: datetime | None = None
    branch: BranchOut | None = None


class CustomerCreate(BaseModel):
    branch_id: UUID
    name: str = Field(min_length=2, max_length=150)
    phone: str = Field(min_length=8, max_length=20)
    address: str = Field(min_length=5)
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    gmaps_link: str | None = None


class CustomerUpdate(BaseModel):
    branch_id: UUID | None = None
    name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, min_length=8, max_length=20)
    address: str | None = Field(default=None, min_length=5)
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    gmaps_link: str | None = None
    churn_status: ChurnStatus | None = None


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_number: str | None
    customer_id: UUID
    branch_id: UUID
    courier_id: UUID | None
    product_id: UUID | None
    qty_bottles: int
    milk_price: Decimal
    bottle_deposit: Decimal
    total_price: Decimal
    payment_status: PaymentStatus
    payment_method: PaymentMethod | None
    order_channel: OrderChannel
    order_date: date
    shipping_date: date | None
    delivered_at: time | None
    delivery_status: DeliveryStatus
    route_number: int | None
    bottles_returned: int
    notes: str | None
    created_at: datetime
    customer: CustomerOut | None = None
    branch: BranchOut | None = None
    courier: CourierOut | None = None
    product: ProductOut | None = None


class OrderCreate(BaseModel):
    customer_id: UUID
    branch_id: UUID
    product_id: UUID | None = None
    qty_bottles: int = Field(ge=1, le=50)
    courier_id: UUID | None = None
    order_channel: OrderChannel = OrderChannel.whatsapp
    shipping_date: date | None = None
    notes: str | None = None
    bottle_deposit: Decimal | None = Field(default=None, ge=0)


class OrderPaymentUpdate(BaseModel):
    payment_status: PaymentStatus
    payment_method: PaymentMethod | None = None


class OrderAssignCourier(BaseModel):
    courier_id: UUID | None = None
    delivery_status: DeliveryStatus | None = None


class OrderStatusUpdate(BaseModel):
    delivery_status: DeliveryStatus


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str | None
    full_name: str
    role: UserRole
    branch_id: UUID | None


class BranchChartItem(BaseModel):
    branch_name: str
    branch_code: str
    order_count: int
    bottle_count: int
    revenue: float


class DashboardSummary(BaseModel):
    total_orders: int
    total_bottles: int
    unpaid_orders: int
    pending_delivery: int
    total_customers: int
    branches: list[BranchChartItem]


class PaginatedOrders(BaseModel):
    items: list[OrderOut]
    total: int
    page: int
    page_size: int


class PendingMapItem(BaseModel):
    order_id: UUID
    order_number: str | None
    customer_name: str
    customer_phone: str
    address: str
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    gmaps_link: str | None = None
    branch_name: str
    courier_name: str | None = None
    delivery_status: DeliveryStatus
    qty_bottles: int
    payment_status: PaymentStatus


class BottleStockOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    branch_id: UUID
    filled_bottles: int
    empty_bottles: int
    dirty_bottles: int
    steril_ready: int
    branch: BranchOut | None = None


class BottleMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    branch_id: UUID
    movement_type: str
    quantity: int
    order_id: UUID | None
    notes: str | None
    created_at: datetime
    branch: BranchOut | None = None


class BottleMovementCreate(BaseModel):
    branch_id: UUID
    movement_type: BottleMovementType
    quantity: int = Field(gt=0)
    order_id: UUID | None = None
    notes: str | None = None


class BranchBottlesSummary(BaseModel):
    branch_id: UUID
    branch_name: str
    branch_code: BranchCode
    total_bottles: int
    customer_count: int


class BottlesAtCustomersOverview(BaseModel):
    total_bottles: int
    customer_count: int
    by_branch: list[BranchBottlesSummary]
    customers: list[CustomerOut]

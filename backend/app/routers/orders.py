from datetime import UTC, date, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.entities import Order
from app.models.enums import BranchCode, DeliveryStatus, PaymentStatus
from app.schemas.admin import (
    OrderAssignCourier,
    OrderCreate,
    OrderOut,
    OrderPaymentUpdate,
    OrderStatusUpdate,
    PaginatedOrders,
    PendingMapItem,
)
from app.services.orders import create_order, order_query_with_relations

router = APIRouter(prefix="/orders", tags=["orders"])


@router.get("", response_model=PaginatedOrders)
def list_orders(
    branch_id: UUID | None = None,
    branch_code: BranchCode | None = None,
    courier_id: UUID | None = None,
    payment_status: PaymentStatus | None = None,
    delivery_status: DeliveryStatus | None = None,
    shipping_date: date | None = None,
    unpaid_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    filters = []
    if branch_id:
        filters.append(Order.branch_id == branch_id)
    if branch_code:
        filters.append(Order.branch.has(code=branch_code))
    if courier_id:
        filters.append(Order.courier_id == courier_id)
    if payment_status:
        filters.append(Order.payment_status == payment_status)
    if delivery_status:
        filters.append(Order.delivery_status == delivery_status)
    if shipping_date:
        filters.append(Order.shipping_date == shipping_date)
    if unpaid_only:
        filters.append(Order.payment_status == PaymentStatus.belum_bayar)

    total = db.scalar(select(func.count()).select_from(Order).where(*filters)) or 0
    stmt = (
        order_query_with_relations()
        .where(*filters)
        .order_by(Order.shipping_date.desc().nullslast(), Order.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = db.scalars(stmt).unique().all()
    return PaginatedOrders(items=items, total=total, page=page, page_size=page_size)


@router.get("/pending-map", response_model=list[PendingMapItem])
def pending_map(
    shipping_date: date | None = None,
    branch_code: BranchCode | None = None,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    target = shipping_date or date.today()
    filters = [
        Order.shipping_date == target,
        Order.delivery_status.in_([DeliveryStatus.pending, DeliveryStatus.shipped]),
    ]
    if branch_code:
        filters.append(Order.branch.has(code=branch_code))

    stmt = (
        order_query_with_relations()
        .where(*filters)
        .order_by(Order.route_number.nullslast(), Order.created_at)
    )
    orders = db.scalars(stmt).unique().all()

    return [
        PendingMapItem(
            order_id=o.id,
            order_number=o.order_number,
            customer_name=o.customer.name if o.customer else "-",
            customer_phone=o.customer.phone if o.customer else "",
            address=o.customer.address if o.customer else "",
            latitude=o.customer.latitude if o.customer else None,
            longitude=o.customer.longitude if o.customer else None,
            gmaps_link=o.customer.gmaps_link if o.customer else None,
            branch_name=o.branch.name if o.branch else "",
            courier_name=o.courier.name if o.courier else None,
            delivery_status=o.delivery_status,
            qty_bottles=o.qty_bottles,
            payment_status=o.payment_status,
        )
        for o in orders
    ]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: UUID, db: Session = Depends(get_db), _: object = Depends(require_admin)):
    order = db.scalar(order_query_with_relations().where(Order.id == order_id))
    if not order:
        raise HTTPException(status_code=404, detail="Order tidak ditemukan")
    return order


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
def create_order_endpoint(payload: OrderCreate, db: Session = Depends(get_db), _: object = Depends(require_admin)):
    order = create_order(db, payload.model_dump())
    db.commit()
    created = db.scalars(order_query_with_relations().where(Order.id == order.id)).unique().first()
    if not created:
        raise HTTPException(status_code=500, detail="Gagal memuat order baru")
    return created


@router.patch("/{order_id}/payment", response_model=OrderOut)
def update_payment(
    order_id: UUID,
    payload: OrderPaymentUpdate,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order tidak ditemukan")
    order.payment_status = payload.payment_status
    order.payment_method = payload.payment_method
    order.updated_at = datetime.now(UTC)
    db.commit()
    return db.scalar(order_query_with_relations().where(Order.id == order_id))


@router.patch("/{order_id}/assign-courier", response_model=OrderOut)
def assign_courier(
    order_id: UUID,
    payload: OrderAssignCourier,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order tidak ditemukan")
    if payload.courier_id is not None:
        order.courier_id = payload.courier_id
    else:
        order.courier_id = None
    order.updated_at = datetime.now(UTC)
    db.commit()
    return db.scalar(order_query_with_relations().where(Order.id == order_id))


@router.patch("/{order_id}/status", response_model=OrderOut)
def update_status(
    order_id: UUID,
    payload: OrderStatusUpdate,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order tidak ditemukan")
    allowed = {DeliveryStatus.pending, DeliveryStatus.shipped, DeliveryStatus.delivered}
    if payload.delivery_status not in allowed:
        raise HTTPException(status_code=400, detail="Status harus pending, shipped, atau delivered")
    order.delivery_status = payload.delivery_status
    order.updated_at = datetime.now(UTC)
    db.commit()
    return db.scalar(order_query_with_relations().where(Order.id == order_id))

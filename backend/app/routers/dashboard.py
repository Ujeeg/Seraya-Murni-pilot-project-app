from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.entities import Branch, Customer, Order
from app.models.enums import DeliveryStatus, PaymentStatus
from app.schemas.admin import BranchChartItem, DashboardSummary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def dashboard_summary(
    shipping_date: date | None = None,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    target_date = shipping_date or date.today()

    total_orders = db.scalar(
        select(func.count()).select_from(Order).where(Order.shipping_date == target_date)
    ) or 0

    total_bottles = db.scalar(
        select(func.coalesce(func.sum(Order.qty_bottles), 0))
        .select_from(Order)
        .where(Order.shipping_date == target_date)
    ) or 0

    unpaid_orders = db.scalar(
        select(func.count())
        .select_from(Order)
        .where(Order.payment_status == PaymentStatus.belum_bayar)
    ) or 0

    pending_delivery = db.scalar(
        select(func.count())
        .select_from(Order)
        .where(
            Order.shipping_date == target_date,
            Order.delivery_status.in_([DeliveryStatus.pending, DeliveryStatus.assigned, DeliveryStatus.shipped]),
        )
    ) or 0

    total_customers = db.scalar(select(func.count()).select_from(Customer)) or 0

    branch_rows = db.execute(
        select(
            Branch.name,
            Branch.code,
            func.count(Order.id),
            func.coalesce(func.sum(Order.qty_bottles), 0),
            func.coalesce(func.sum(Order.total_price), 0),
        )
        .outerjoin(Order, (Order.branch_id == Branch.id) & (Order.shipping_date == target_date))
        .group_by(Branch.id, Branch.name, Branch.code)
        .order_by(Branch.name)
    ).all()

    branches = [
        BranchChartItem(
            branch_name=row[0],
            branch_code=row[1].value if hasattr(row[1], "value") else str(row[1]),
            order_count=int(row[2] or 0),
            bottle_count=int(row[3] or 0),
            revenue=float(row[4] or 0),
        )
        for row in branch_rows
    ]

    return DashboardSummary(
        total_orders=total_orders,
        total_bottles=int(total_bottles),
        unpaid_orders=unpaid_orders,
        pending_delivery=pending_delivery,
        total_customers=total_customers,
        branches=branches,
    )

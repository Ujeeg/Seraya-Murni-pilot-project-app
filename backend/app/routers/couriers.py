from datetime import UTC, date, datetime
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import require_admin
from app.models.entities import Courier
from app.models.enums import BranchCode
from app.schemas.admin import CourierCreate, CourierOut, MessageOut

router = APIRouter(prefix="/couriers", tags=["couriers"])


@router.get("", response_model=list[CourierOut])
def list_couriers(
    branch_id: UUID | None = None,
    branch_code: BranchCode | None = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    stmt = select(Courier).options(joinedload(Courier.branch))
    if branch_id:
        stmt = stmt.where(Courier.branch_id == branch_id)
    if branch_code:
        stmt = stmt.join(Courier.branch).where(Courier.branch.has(code=branch_code))
    if active_only:
        stmt = stmt.where(Courier.is_active.is_(True))
    return db.scalars(stmt.order_by(Courier.name)).unique().all()


@router.post("", response_model=CourierOut, status_code=status.HTTP_201_CREATED)
def create_courier(payload: CourierCreate, db: Session = Depends(get_db), _: object = Depends(require_admin)):
    courier = Courier(
        id=uuid4(),
        branch_id=payload.branch_id,
        name=payload.name,
        phone=payload.phone,
        created_at=datetime.now(UTC),
        updated_at=datetime.now(UTC),
    )
    db.add(courier)
    db.commit()
    return db.scalar(select(Courier).options(joinedload(Courier.branch)).where(Courier.id == courier.id))

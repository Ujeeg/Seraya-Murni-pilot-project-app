from datetime import UTC, datetime
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import require_admin
from app.models.entities import Customer
from app.models.enums import BranchCode, ChurnStatus
from app.schemas.admin import CustomerCreate, CustomerOut, CustomerUpdate, MessageOut

router = APIRouter(prefix="/customers", tags=["customers"])


@router.get("", response_model=list[CustomerOut])
def list_customers(
    branch_id: UUID | None = None,
    branch_code: BranchCode | None = None,
    search: str | None = None,
    churn_status: ChurnStatus | None = None,
    limit: int = Query(default=50, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    stmt = select(Customer).options(joinedload(Customer.branch))
    if branch_id:
        stmt = stmt.where(Customer.branch_id == branch_id)
    if branch_code:
        stmt = stmt.join(Customer.branch).where(Customer.branch.has(code=branch_code))
    if churn_status:
        stmt = stmt.where(Customer.churn_status == churn_status)
    if search:
        pattern = f"%{search}%"
        stmt = stmt.where(or_(Customer.name.ilike(pattern), Customer.phone.ilike(pattern)))
    stmt = stmt.order_by(Customer.name).limit(limit).offset(offset)
    return db.scalars(stmt).unique().all()


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(customer_id: UUID, db: Session = Depends(get_db), _: object = Depends(require_admin)):
    customer = db.scalar(select(Customer).options(joinedload(Customer.branch)).where(Customer.id == customer_id))
    if not customer:
        raise HTTPException(status_code=404, detail="Customer tidak ditemukan")
    return customer


@router.post("", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
def create_customer(payload: CustomerCreate, db: Session = Depends(get_db), _: object = Depends(require_admin)):
    customer = Customer(
        id=uuid4(),
        branch_id=payload.branch_id,
        name=payload.name,
        phone=payload.phone,
        address=payload.address,
        latitude=payload.latitude,
        longitude=payload.longitude,
        gmaps_link=payload.gmaps_link,
        created_at=datetime.now(UTC),
        updated_at=datetime.now(UTC),
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return db.scalar(select(Customer).options(joinedload(Customer.branch)).where(Customer.id == customer.id))


@router.patch("/{customer_id}", response_model=CustomerOut)
def update_customer(
    customer_id: UUID,
    payload: CustomerUpdate,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    customer = db.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer tidak ditemukan")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(customer, field, value)
    customer.updated_at = datetime.now(UTC)
    db.commit()
    return db.scalar(select(Customer).options(joinedload(Customer.branch)).where(Customer.id == customer_id))


@router.get("/stats/count")
def customer_count(db: Session = Depends(get_db), _: object = Depends(require_admin)):
    total = db.scalar(select(func.count()).select_from(Customer))
    return {"total": total}

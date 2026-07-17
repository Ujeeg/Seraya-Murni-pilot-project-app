from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.schemas.admin import BottlesAtCustomersOverview
from app.services.bottles import bottles_at_customers_overview

router = APIRouter(prefix="/bottles", tags=["bottles"])


@router.get("/at-customers", response_model=BottlesAtCustomersOverview)
def list_bottles_at_customers(
    branch_id: UUID | None = None,
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    data = bottles_at_customers_overview(db, branch_id=branch_id)
    return BottlesAtCustomersOverview(**data)

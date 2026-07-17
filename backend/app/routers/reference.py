from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.entities import Branch, Product
from app.schemas.admin import BranchOut, ProductOut

router = APIRouter(tags=["reference"])


@router.get("/branches", response_model=list[BranchOut])
def list_branches(db: Session = Depends(get_db), _: object = Depends(require_admin)):
    return db.scalars(select(Branch).where(Branch.is_active.is_(True)).order_by(Branch.name)).all()


@router.get("/products", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db), _: object = Depends(require_admin)):
    return db.scalars(select(Product).where(Product.is_active.is_(True)).order_by(Product.qty_bottles)).all()

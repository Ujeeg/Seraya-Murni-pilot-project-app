from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_admin
from app.models.entities import Customer
from app.services.orders import (
    DEPOSIT_PER_BOTTLE,
    calculate_bottle_deposit,
    calculate_deposit_bottles,
    calculate_order_prices,
    pricing_formula_label,
)

router = APIRouter(prefix="/pricing", tags=["pricing"])


@router.get("/calculate")
def calculate_price(
    qty_bottles: int = Query(ge=1, le=50),
    customer_id: UUID | None = None,
    bottle_deposit: Decimal | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
    _: object = Depends(require_admin),
):
    bottles_on_customer = 0
    if customer_id:
        customer = db.get(Customer, customer_id)
        if not customer:
            raise HTTPException(status_code=404, detail="Customer tidak ditemukan")
        bottles_on_customer = customer.bottles_on_customer or 0

    deposit_bottles = calculate_deposit_bottles(qty_bottles, bottles_on_customer)
    suggested_deposit = calculate_bottle_deposit(qty_bottles, bottles_on_customer)
    milk_price, deposit, total_price = calculate_order_prices(
        db,
        qty_bottles,
        bottles_on_customer=bottles_on_customer,
        bottle_deposit=bottle_deposit,
    )
    pairs, singles = qty_bottles // 2, qty_bottles % 2
    formula_tpl = pricing_formula_label(db)
    return {
        "qty_bottles": qty_bottles,
        "milk_price": float(milk_price),
        "bottle_deposit": float(deposit),
        "total_price": float(total_price),
        "formula": formula_tpl.format(pairs=pairs, singles=singles),
        "bottles_on_customer": bottles_on_customer,
        "deposit_bottles": deposit_bottles,
        "suggested_deposit": float(suggested_deposit),
        "deposit_per_bottle": float(DEPOSIT_PER_BOTTLE),
    }

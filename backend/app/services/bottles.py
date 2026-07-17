from uuid import UUID

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, joinedload

from app.models.entities import Branch, Customer


def bottles_at_customers_overview(db: Session, branch_id: UUID | None = None) -> dict:
    customer_filters = [Customer.bottles_on_customer > 0]
    if branch_id:
        customer_filters.append(Customer.branch_id == branch_id)

    total_bottles = db.scalar(
        select(func.coalesce(func.sum(Customer.bottles_on_customer), 0)).where(*customer_filters)
    ) or 0

    customer_count = db.scalar(
        select(func.count()).select_from(Customer).where(*customer_filters)
    ) or 0

    branch_rows = db.execute(
        select(
            Branch.id,
            Branch.name,
            Branch.code,
            func.coalesce(func.sum(Customer.bottles_on_customer), 0).label("total_bottles"),
            func.count(
                case((Customer.bottles_on_customer > 0, Customer.id))
            ).label("customer_count"),
        )
        .outerjoin(Customer, Customer.branch_id == Branch.id)
        .group_by(Branch.id, Branch.name, Branch.code)
        .order_by(Branch.name)
    ).all()

    by_branch = [
        {
            "branch_id": row.id,
            "branch_name": row.name,
            "branch_code": row.code,
            "total_bottles": int(row.total_bottles),
            "customer_count": int(row.customer_count),
        }
        for row in branch_rows
    ]

    customers = list(
        db.scalars(
            select(Customer)
            .options(joinedload(Customer.branch))
            .where(*customer_filters)
            .order_by(Customer.bottles_on_customer.desc(), Customer.name)
        ).unique().all()
    )

    return {
        "total_bottles": int(total_bottles),
        "customer_count": int(customer_count),
        "by_branch": by_branch,
        "customers": customers,
    }

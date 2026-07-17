"""Seed admin user untuk development."""

from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import select

from app.auth.password import hash_password
from app.database import SessionLocal
from app.models.entities import User
from app.models.enums import UserRole

ADMIN_EMAIL = "admin@origimilk.local"
ADMIN_PASSWORD = "admin123"


def main():
    db = SessionLocal()
    try:
        existing = db.scalar(select(User).where(User.email == ADMIN_EMAIL))
        if existing:
            print(f"Admin sudah ada: {ADMIN_EMAIL}")
            return

        user = User(
            id=uuid4(),
            email=ADMIN_EMAIL,
            password_hash=hash_password(ADMIN_PASSWORD),
            full_name="Admin Origimilk",
            role=UserRole.admin,
            is_active=True,
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
        )
        db.add(user)
        db.commit()
        print("Admin user dibuat:")
        print(f"  Email   : {ADMIN_EMAIL}")
        print(f"  Password: {ADMIN_PASSWORD}")
    finally:
        db.close()


if __name__ == "__main__":
    main()

import enum


class UserRole(str, enum.Enum):
    super_admin = "super_admin"
    admin = "admin"
    courier = "courier"
    production = "production"
    dashboard = "dashboard"
    hr = "hr"


class PaymentStatus(str, enum.Enum):
    belum_bayar = "belum_bayar"
    lunas = "lunas"


class PaymentMethod(str, enum.Enum):
    cash = "cash"
    transfer = "transfer"
    qris = "qris"


class OrderChannel(str, enum.Enum):
    whatsapp = "whatsapp"
    outlet = "outlet"
    phone = "phone"
    other = "other"


class DeliveryStatus(str, enum.Enum):
    pending = "pending"
    assigned = "assigned"
    shipped = "shipped"
    delivered = "delivered"
    cancelled = "cancelled"


class BranchCode(str, enum.Enum):
    bandung = "bandung"
    kbp = "kbp"
    karawang = "karawang"


class ChurnStatus(str, enum.Enum):
    active = "active"
    churn = "churn"


class BottleMovementType(str, enum.Enum):
    production_in = "production_in"
    delivery_out = "delivery_out"
    return_in = "return_in"
    shipping_out = "shipping_out"
    shipping_in = "shipping_in"
    dirty = "dirty"
    reject = "reject"
    sterilized = "sterilized"
    adjustment = "adjustment"

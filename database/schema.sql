-- =============================================================================
-- Origimilk / Seraya Murni — Database Schema (PostgreSQL)
-- Optimized from: Database_Marketing, Laporan Produksi, Absen Karyawan
-- Conventions: snake_case, UUID PK, timestamptz, 3NF baseline
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- ENUMS
-- -----------------------------------------------------------------------------

CREATE TYPE user_role AS ENUM (
  'super_admin',
  'admin',
  'courier',
  'production',
  'dashboard',
  'hr'
);

CREATE TYPE payment_status AS ENUM ('belum_bayar', 'lunas');

CREATE TYPE payment_method AS ENUM ('cash', 'transfer', 'qris');

CREATE TYPE order_channel AS ENUM ('whatsapp', 'outlet', 'phone', 'other');

CREATE TYPE delivery_status AS ENUM (
  'pending',
  'assigned',
  'shipped',
  'delivered',
  'cancelled'
);

CREATE TYPE branch_code AS ENUM ('bandung', 'kbp', 'karawang');

CREATE TYPE employee_position AS ENUM (
  'crew_store',
  'admin_cs',
  'courier',
  'production',
  'driver',
  'owner'
);

CREATE TYPE churn_status AS ENUM ('active', 'churn');

CREATE TYPE batch_status AS ENUM (
  'receiving',
  'pasteurizing',
  'ready',
  'shipped',
  'closed'
);

CREATE TYPE bottle_movement_type AS ENUM (
  'production_in',       -- botol isi dari produksi
  'delivery_out',        -- kirim ke customer
  'return_in',           -- botol kosong dari customer
  'shipping_out',        -- distribusi antar cabang
  'shipping_in',         -- terima dari produksi
  'dirty',               -- tandai kotor
  'reject',              -- pecah/reject
  'sterilized',          -- siap pakai
  'adjustment'           -- koreksi manual
);

-- -----------------------------------------------------------------------------
-- CORE: CABANG (satu sumber kebenaran — menggantikan 3 ID berbeda di spreadsheet)
-- -----------------------------------------------------------------------------

CREATE TABLE branches (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          branch_code NOT NULL UNIQUE,
  name          VARCHAR(100) NOT NULL,
  phone         VARCHAR(20),
  address       TEXT,
  latitude      DECIMAL(10, 7),
  longitude     DECIMAL(10, 7),
  gmaps_link    TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE branches IS 'Cabang operasional: Bandung, KBP, Karawang';

-- -----------------------------------------------------------------------------
-- AUTH & USERS
-- -----------------------------------------------------------------------------

CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           VARCHAR(255) UNIQUE,
  phone           VARCHAR(20) UNIQUE,
  password_hash   VARCHAR(255),
  full_name       VARCHAR(150) NOT NULL,
  role            user_role NOT NULL,
  branch_id       UUID REFERENCES branches(id) ON DELETE SET NULL,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_branch_id ON users(branch_id);

-- -----------------------------------------------------------------------------
-- HR: KARYAWAN & ABSENSI
-- -----------------------------------------------------------------------------

CREATE TABLE employees (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  branch_id     UUID NOT NULL REFERENCES branches(id),
  full_name     VARCHAR(150) NOT NULL,
  phone         VARCHAR(20),
  position      employee_position NOT NULL,
  photo_url     TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_employees_branch_id ON employees(branch_id);
CREATE INDEX idx_employees_position ON employees(position);

CREATE TABLE attendances (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id     UUID NOT NULL REFERENCES employees(id),
  attendance_date DATE NOT NULL,
  clock_in        TIME NOT NULL,
  clock_out       TIME,
  work_duration   INTERVAL GENERATED ALWAYS AS (
    CASE
      WHEN clock_out IS NOT NULL THEN clock_out - clock_in
      ELSE NULL
    END
  ) STORED,
  latitude        DECIMAL(10, 7),
  longitude       DECIMAL(10, 7),
  activity        VARCHAR(100),
  photo_in_url    TEXT,
  photo_out_url   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_attendance_per_day UNIQUE (employee_id, attendance_date),
  CONSTRAINT chk_clock_out_after_in CHECK (
    clock_out IS NULL OR clock_out >= clock_in
  )
);

CREATE INDEX idx_attendances_employee_date ON attendances(employee_id, attendance_date DESC);
CREATE INDEX idx_attendances_date ON attendances(attendance_date DESC);

-- -----------------------------------------------------------------------------
-- MARKETING: CUSTOMER, PRODUK, KURIR, ORDER
-- -----------------------------------------------------------------------------

CREATE TABLE customers (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id             UUID NOT NULL REFERENCES branches(id),
  name                  VARCHAR(150) NOT NULL,
  phone                 VARCHAR(20) NOT NULL,
  address               TEXT NOT NULL,
  latitude              DECIMAL(10, 7),
  longitude             DECIMAL(10, 7),
  gmaps_link            TEXT,
  bottles_ordered_total INTEGER NOT NULL DEFAULT 0,
  bottles_on_customer   INTEGER NOT NULL DEFAULT 0,
  bottle_deposit_count  INTEGER NOT NULL DEFAULT 0,
  churn_status          churn_status NOT NULL DEFAULT 'active',
  last_order_at         TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customers_branch_id ON customers(branch_id);
CREATE INDEX idx_customers_churn ON customers(churn_status);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_last_order ON customers(last_order_at DESC);

CREATE TABLE products (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(100) NOT NULL,
  qty_bottles   SMALLINT NOT NULL CHECK (qty_bottles > 0),
  milk_price    DECIMAL(12, 2) NOT NULL CHECK (milk_price >= 0),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_product_qty UNIQUE (qty_bottles)
);

COMMENT ON TABLE products IS 'Harga susu per jumlah botol: 1=35rb, 2=65rb, 3=100rb, dst';

CREATE TABLE couriers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  employee_id   UUID UNIQUE REFERENCES employees(id) ON DELETE SET NULL,
  branch_id     UUID NOT NULL REFERENCES branches(id),
  name          VARCHAR(100) NOT NULL,
  phone         VARCHAR(20) NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_couriers_branch_id ON couriers(branch_id);

CREATE TABLE orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number      VARCHAR(20) UNIQUE,
  customer_id       UUID NOT NULL REFERENCES customers(id),
  branch_id         UUID NOT NULL REFERENCES branches(id),
  courier_id        UUID REFERENCES couriers(id) ON DELETE SET NULL,
  product_id        UUID REFERENCES products(id) ON DELETE SET NULL,

  qty_bottles       SMALLINT NOT NULL CHECK (qty_bottles > 0),
  milk_price        DECIMAL(12, 2) NOT NULL DEFAULT 0,
  bottle_deposit    DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total_price       DECIMAL(12, 2) NOT NULL DEFAULT 0,

  payment_status    payment_status NOT NULL DEFAULT 'belum_bayar',
  payment_method    payment_method,
  order_channel     order_channel NOT NULL DEFAULT 'whatsapp',

  order_date        DATE NOT NULL DEFAULT CURRENT_DATE,
  shipping_date     DATE,
  delivered_at      TIME,
  delivery_status   delivery_status NOT NULL DEFAULT 'pending',

  route_number      SMALLINT,
  bottles_returned  SMALLINT NOT NULL DEFAULT 0,
  notes             TEXT,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_total_price CHECK (total_price = milk_price + bottle_deposit)
);

CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_branch_id ON orders(branch_id);
CREATE INDEX idx_orders_courier_id ON orders(courier_id);
CREATE INDEX idx_orders_shipping_date ON orders(shipping_date DESC);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);
CREATE INDEX idx_orders_delivery_status ON orders(delivery_status);
CREATE INDEX idx_orders_branch_shipping ON orders(branch_id, shipping_date DESC);

CREATE TABLE order_photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  photo_url   TEXT NOT NULL,
  photo_type  VARCHAR(30) NOT NULL DEFAULT 'delivery_proof',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_photos_order_id ON order_photos(order_id);

-- -----------------------------------------------------------------------------
-- PRODUKSI: SUPPLIER, BATCH, PENERIMAAN, PASTEURISASI, SHIPPING
-- -----------------------------------------------------------------------------

CREATE TABLE suppliers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL UNIQUE,
  phone       VARCHAR(20),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE production_batches (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_code          VARCHAR(20) NOT NULL UNIQUE,
  production_date     DATE NOT NULL,
  responsible_id      UUID REFERENCES employees(id) ON DELETE SET NULL,
  status              batch_status NOT NULL DEFAULT 'receiving',
  notes               TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_batches_date ON production_batches(production_date DESC);
CREATE INDEX idx_batches_status ON production_batches(status);

-- Beberapa supplier bisa kirim susu dalam satu batch (sesuai data asli)
CREATE TABLE milk_receipts (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id              UUID NOT NULL REFERENCES production_batches(id) ON DELETE CASCADE,
  supplier_id           UUID NOT NULL REFERENCES suppliers(id),
  volume_liters         DECIMAL(8, 2) NOT NULL CHECK (volume_liters > 0),
  arrival_time          TIME NOT NULL,
  arrival_temperature   DECIMAL(5, 2),
  alcohol_test          DECIMAL(6, 2) DEFAULT 0,
  lactoscan_test        DECIMAL(6, 2) DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_milk_receipts_batch_id ON milk_receipts(batch_id);
CREATE INDEX idx_milk_receipts_supplier_id ON milk_receipts(supplier_id);

-- Satu record pasteurisasi per batch
CREATE TABLE pasteurization_records (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id              UUID NOT NULL UNIQUE REFERENCES production_batches(id) ON DELETE CASCADE,
  started_at            TIME NOT NULL,
  finished_at           TIME NOT NULL,
  hold_duration         INTERVAL GENERATED ALWAYS AS (finished_at - started_at) STORED,
  heating_temperature   DECIMAL(5, 2) NOT NULL DEFAULT 80,
  thawing_minutes       SMALLINT,
  total_bottles_output  INTEGER NOT NULL CHECK (total_bottles_output > 0),
  milk_shrinkage_liters DECIMAL(6, 2) NOT NULL DEFAULT 0,
  bottle_condition      VARCHAR(20) NOT NULL DEFAULT 'baik',
  dirty_bottles         INTEGER NOT NULL DEFAULT 0,
  rejected_bottles      INTEGER NOT NULL DEFAULT 0,
  steril_ready_bottles  INTEGER NOT NULL DEFAULT 0,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_pasteurization_time CHECK (finished_at > started_at)
);

-- Distribusi hasil produksi ke cabang (BDG, KBP, KRW per batch)
CREATE TABLE production_shipments (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id                UUID NOT NULL REFERENCES production_batches(id) ON DELETE CASCADE,
  branch_id               UUID NOT NULL REFERENCES branches(id),
  shipment_date           DATE NOT NULL,
  driver_name             VARCHAR(100),
  assistant_name          VARCHAR(100),
  departed_at             TIME,
  arrived_at              TIME,
  box_temp_departure      DECIMAL(5, 2),
  box_temp_arrival        DECIMAL(5, 2),
  bottles_filled          INTEGER NOT NULL DEFAULT 0,
  empty_bottles_brought   INTEGER NOT NULL DEFAULT 0,
  received_by             VARCHAR(100),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_prod_shipments_batch ON production_shipments(batch_id);
CREATE INDEX idx_prod_shipments_branch ON production_shipments(branch_id);
CREATE INDEX idx_prod_shipments_date ON production_shipments(shipment_date DESC);

-- -----------------------------------------------------------------------------
-- INVENTORI BOTOL KACA (siklus: produksi → cabang → customer → retur)
-- -----------------------------------------------------------------------------

CREATE TABLE bottle_stock (
  branch_id         UUID PRIMARY KEY REFERENCES branches(id),
  filled_bottles    INTEGER NOT NULL DEFAULT 0 CHECK (filled_bottles >= 0),
  empty_bottles     INTEGER NOT NULL DEFAULT 0 CHECK (empty_bottles >= 0),
  dirty_bottles     INTEGER NOT NULL DEFAULT 0 CHECK (dirty_bottles >= 0),
  steril_ready      INTEGER NOT NULL DEFAULT 0 CHECK (steril_ready >= 0),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bottle_movements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id       UUID NOT NULL REFERENCES branches(id),
  movement_type   bottle_movement_type NOT NULL,
  quantity        INTEGER NOT NULL CHECK (quantity > 0),
  batch_id        UUID REFERENCES production_batches(id) ON DELETE SET NULL,
  order_id        UUID REFERENCES orders(id) ON DELETE SET NULL,
  notes           TEXT,
  created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bottle_movements_branch ON bottle_movements(branch_id, created_at DESC);
CREATE INDEX idx_bottle_movements_type ON bottle_movements(movement_type);

-- -----------------------------------------------------------------------------
-- MIGRASI: mapping ID lama spreadsheet → UUID baru
-- -----------------------------------------------------------------------------

CREATE TABLE legacy_id_mappings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name  VARCHAR(50) NOT NULL,
  legacy_id   VARCHAR(50) NOT NULL,
  new_id      UUID NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_legacy_mapping UNIQUE (table_name, legacy_id)
);

CREATE INDEX idx_legacy_mappings_lookup ON legacy_id_mappings(table_name, legacy_id);

-- -----------------------------------------------------------------------------
-- SEED DATA
-- -----------------------------------------------------------------------------

INSERT INTO branches (code, name, phone, address, latitude, longitude, gmaps_link) VALUES
  ('bandung',  'Bandung',  '085157961196', 'Jl. H. Wasid No.29, Lebakgede, Coblong, Bandung', -6.8964336, 107.6170641, 'https://maps.app.goo.gl/92pfX9ULn7FsxTL19'),
  ('kbp',      'KBP',      '08328639821',  'Jl. Parahyangan Raya Kav. 3, Padalarang, Bandung Barat', -6.8682504, 107.4644510, 'https://maps.app.goo.gl/RGppMKH5s9MQRdxG8'),
  ('karawang', 'Karawang', NULL,           NULL, NULL, NULL, NULL);

INSERT INTO products (name, qty_bottles, milk_price) VALUES
  ('Susu Murni 1 Botol',  1, 35000.00),
  ('Susu Murni 2 Botol',  2, 65000.00),
  ('Susu Murni 3 Botol',  3, 100000.00),
  ('Susu Murni 5 Botol',  5, 160000.00);

INSERT INTO suppliers (name) VALUES
  ('Koperasi ciko'),
  ('Mang iwi'),
  ('Mang iwa'),
  ('Temen Kang kos'),
  ('Kang kos');

INSERT INTO bottle_stock (branch_id, filled_bottles, empty_bottles)
SELECT id, 0, 0 FROM branches;

-- -----------------------------------------------------------------------------
-- VIEWS: Dashboard & Laporan WhatsApp
-- -----------------------------------------------------------------------------

CREATE VIEW v_daily_sales AS
SELECT
  o.branch_id,
  b.name AS branch_name,
  o.shipping_date,
  COUNT(*) AS total_orders,
  SUM(o.qty_bottles) AS total_bottles,
  SUM(o.total_price) FILTER (WHERE o.payment_status = 'lunas') AS total_revenue,
  COUNT(*) FILTER (WHERE o.payment_status = 'belum_bayar') AS unpaid_orders
FROM orders o
JOIN branches b ON b.id = o.branch_id
WHERE o.delivery_status = 'delivered'
GROUP BY o.branch_id, b.name, o.shipping_date;

CREATE VIEW v_production_report AS
SELECT
  pb.batch_code,
  pb.production_date,
  e.full_name AS responsible_person,
  COALESCE(SUM(mr.volume_liters), 0) AS total_milk_liters,
  pr.total_bottles_output,
  pr.milk_shrinkage_liters,
  pr.heating_temperature,
  pr.hold_duration,
  pr.dirty_bottles,
  pr.rejected_bottles,
  pr.steril_ready_bottles
FROM production_batches pb
LEFT JOIN employees e ON e.id = pb.responsible_id
LEFT JOIN milk_receipts mr ON mr.batch_id = pb.id
LEFT JOIN pasteurization_records pr ON pr.batch_id = pb.id
GROUP BY
  pb.id, pb.batch_code, pb.production_date, e.full_name,
  pr.total_bottles_output, pr.milk_shrinkage_liters,
  pr.heating_temperature, pr.hold_duration,
  pr.dirty_bottles, pr.rejected_bottles, pr.steril_ready_bottles;

CREATE VIEW v_customer_map AS
SELECT
  c.id,
  c.name,
  c.phone,
  c.address,
  c.latitude,
  c.longitude,
  c.churn_status,
  b.name AS branch_name,
  c.bottles_on_customer,
  c.last_order_at
FROM customers c
JOIN branches b ON b.id = c.branch_id
WHERE c.latitude IS NOT NULL AND c.longitude IS NOT NULL;

-- -----------------------------------------------------------------------------
-- TRIGGER: auto-update updated_at
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_branches_updated BEFORE UPDATE ON branches FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_employees_updated BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_attendances_updated BEFORE UPDATE ON attendances FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_couriers_updated BEFORE UPDATE ON couriers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_orders_updated BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_suppliers_updated BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_batches_updated BEFORE UPDATE ON production_batches FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pasteurization_updated BEFORE UPDATE ON pasteurization_records FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_prod_shipments_updated BEFORE UPDATE ON production_shipments FOR EACH ROW EXECUTE FUNCTION set_updated_at();

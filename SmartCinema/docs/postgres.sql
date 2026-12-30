-- Optional target for a single branch, one schema per cinema. This file does
-- not change the web deployment (which uses D1 and drizzle/*.sql).
BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE SCHEMA cinema;
SET LOCAL search_path = cinema,public;
CREATE TABLE accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), platform_id text UNIQUE NOT NULL,
 role text NOT NULL CHECK (role IN ('admin','branch','staff','guest')),
 active boolean NOT NULL DEFAULT true, points bigint NOT NULL DEFAULT 0 CHECK(points>=0)
);
CREATE TABLE employees (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 badge text NOT NULL UNIQUE, name text NOT NULL, account_id uuid UNIQUE REFERENCES accounts
);
CREATE TABLE films (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 title text NOT NULL, director text, actors text[], genres text[] NOT NULL,
 poster text, trailer text, runtime int NOT NULL CHECK(runtime BETWEEN 10 AND 360),
 age text NOT NULL CHECK(age IN ('P','K','T13','T16','T18','C13','C16','C18')), archived boolean DEFAULT false
);
CREATE TABLE editions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, film_id bigint NOT NULL REFERENCES films ON DELETE RESTRICT,
 format text NOT NULL CHECK(format IN ('2D','RealD 3D','IMAX 3D','4DX 3D')),
 audio text NOT NULL, UNIQUE(film_id,format,audio)
);
CREATE TABLE licenses (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, edition_id bigint NOT NULL REFERENCES editions,
 distributor text NOT NULL, valid daterange NOT NULL CHECK(NOT isempty(valid)),
 share numeric(5,2) NOT NULL CHECK(share BETWEEN 0 AND 100)
);
CREATE TABLE halls (
 id integer PRIMARY KEY, label text NOT NULL UNIQUE, floor smallint NOT NULL,
 screen text NOT NULL, audio text NOT NULL, hvac_kw numeric(7,2) NOT NULL CHECK(hvac_kw>0),
 cleaning_min int NOT NULL CHECK(cleaning_min BETWEEN 5 AND 90),
 uv_min int NOT NULL CHECK(uv_min BETWEEN 0 AND 90)
);
CREATE TABLE seats (
 hall_id int REFERENCES halls, code varchar(8),
 kind text NOT NULL CHECK(kind IN ('regular','vip','couple','access','off')),
 lock_reason text, locked_until timestamptz, PRIMARY KEY(hall_id,code)
);
CREATE TABLE screenings (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 hall_id int NOT NULL REFERENCES halls, license_id bigint NOT NULL REFERENCES licenses,
 starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, clean_until timestamptz NOT NULL,
 status text NOT NULL CHECK(status IN ('draft','published','soldout','cancelled')),
 special boolean NOT NULL DEFAULT false, price bigint NOT NULL CHECK(price>0),
 CHECK(starts_at<ends_at AND ends_at<clean_until), UNIQUE(id,hall_id),
 EXCLUDE USING gist (hall_id WITH =,tstzrange(starts_at,clean_until,'[)') WITH &&) WHERE(status<>'cancelled')
);
CREATE FUNCTION cinema.schedule_guard() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE duration int; gap int; valid_days daterange;
BEGIN
  SELECT f.runtime,h.cleaning_min+h.uv_min,l.valid INTO STRICT duration,gap,valid_days
    FROM cinema.licenses l JOIN cinema.editions e ON e.id=l.edition_id JOIN cinema.films f ON f.id=e.film_id
    JOIN cinema.halls h ON h.id=NEW.hall_id WHERE l.id=NEW.license_id AND NOT f.archived;
  IF NOT (valid_days @> (NEW.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) THEN RAISE EXCEPTION 'license expired'; END IF;
  NEW.ends_at:=NEW.starts_at+make_interval(mins=>duration);
  NEW.clean_until:=NEW.ends_at+make_interval(mins=>gap);
  RETURN NEW;
END; $$;
CREATE TRIGGER schedule_guard BEFORE INSERT OR UPDATE OF starts_at,hall_id,license_id,ends_at,clean_until ON screenings FOR EACH ROW EXECUTE FUNCTION cinema.schedule_guard();
CREATE TABLE shifts (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, employee_id bigint NOT NULL REFERENCES employees,
 hall_id int REFERENCES halls, station text, duty text NOT NULL CHECK(duty IN ('sales','food','gate','tech','clean','usher')),
 period tstzrange NOT NULL CHECK(NOT isempty(period)), clock_in timestamptz, clock_out timestamptz,
 handover text, cash bigint CHECK(cash>=0), pos bigint CHECK(pos>=0),
 CHECK((station IS NULL)<>(hall_id IS NULL)), CHECK(clock_out IS NULL OR (clock_in IS NOT NULL AND clock_out>=clock_in)),
 EXCLUDE USING gist(employee_id WITH =,period WITH &&)
);
CREATE UNIQUE INDEX one_open_shift ON shifts(employee_id) WHERE clock_in IS NOT NULL AND clock_out IS NULL;
CREATE TABLE prices (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, criterion jsonb NOT NULL,
 add_vnd bigint NOT NULL DEFAULT 0, discount numeric(5,2) CHECK(discount BETWEEN 0 AND 100)
);
CREATE TABLE vouchers (
 code text PRIMARY KEY, mode text CHECK(mode IN ('percent','fixed','gift')) NOT NULL,
 amount bigint NOT NULL CHECK(amount>=0), expires date, active boolean DEFAULT true,
 CHECK(mode<>'percent' OR amount<=100)
);
CREATE TABLE receipts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid NOT NULL UNIQUE,
 customer uuid REFERENCES accounts, cashier_shift bigint REFERENCES shifts,
 voucher text REFERENCES vouchers, created timestamptz NOT NULL DEFAULT now(), canceled_at timestamptz,
 method text NOT NULL, ticket_vnd bigint NOT NULL CHECK(ticket_vnd>=0),
 food_vnd bigint NOT NULL CHECK(food_vnd>=0), service_vnd bigint NOT NULL CHECK(service_vnd>=0),
 split_vnd bigint NOT NULL CHECK(split_vnd BETWEEN 0 AND ticket_vnd), quote jsonb NOT NULL
);
CREATE TABLE tickets (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), receipt_id uuid NOT NULL REFERENCES receipts,
 screening_id bigint NOT NULL, hall_id int NOT NULL, seat varchar(8) NOT NULL,
 canceled_at timestamptz, scanned_at timestamptz, FOREIGN KEY(screening_id,hall_id) REFERENCES screenings(id,hall_id),
 FOREIGN KEY(hall_id,seat) REFERENCES seats(hall_id,code)
);
CREATE UNIQUE INDEX one_live_ticket ON tickets(screening_id,seat) WHERE canceled_at IS NULL;
CREATE TABLE approvals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), receipt_id uuid NOT NULL REFERENCES receipts,
 kind text CHECK(kind IN ('refund','move')), request text NOT NULL, decided_by uuid REFERENCES accounts,
 result boolean, reason text, created timestamptz NOT NULL DEFAULT now(), decided_at timestamptz
);
CREATE UNIQUE INDEX pending_approval ON approvals(receipt_id) WHERE decided_at IS NULL;
CREATE TABLE glasses_stock (
 state text PRIMARY KEY CHECK(state IN ('single','clean','uv','bad','retired')),
 quantity int NOT NULL CHECK(quantity>=0)
);
CREATE TABLE glasses_log (
 screening_id bigint PRIMARY KEY REFERENCES screenings, issued int DEFAULT 0 NOT NULL,
 returned int DEFAULT 0 NOT NULL, lost int DEFAULT 0 NOT NULL, broken int DEFAULT 0 NOT NULL,
 single_sold int DEFAULT 0 NOT NULL, in_hall int DEFAULT 0 NOT NULL,
 CHECK(least(issued,returned,lost,broken,single_sold,in_hall)>=0 AND returned+lost+broken+in_hall<=issued)
);
CREATE TABLE projectors (
 hall_id int PRIMARY KEY REFERENCES halls, hours numeric(10,2) CHECK(hours>=0), last_on timestamptz,
 service_limit int CHECK(service_limit>0), due date, polarizer text, light text
);
CREATE TABLE supplies (
 sku text PRIMARY KEY, name text NOT NULL, unit text NOT NULL, quantity int NOT NULL CHECK(quantity>=0),
 threshold int NOT NULL CHECK(threshold>=0)
);
CREATE TABLE products (
 id text PRIMARY KEY, name text NOT NULL, price bigint NOT NULL CHECK(price>=0),
 film_id bigint REFERENCES films, active boolean NOT NULL DEFAULT true
);
CREATE TABLE recipes (
 product text REFERENCES products, material text REFERENCES supplies, qty int NOT NULL CHECK(qty>0), PRIMARY KEY(product,material)
);
CREATE TABLE sale_items (
 receipt_id uuid REFERENCES receipts, product text REFERENCES products,
 count int NOT NULL CHECK(count>0), price bigint NOT NULL CHECK(price>=0),PRIMARY KEY(receipt_id,product)
);
CREATE TABLE arcade_plays (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid NOT NULL UNIQUE, customer uuid NOT NULL REFERENCES accounts,
 machine text NOT NULL CHECK(machine IN ('claw','punch')), floor smallint NOT NULL, amount bigint NOT NULL CHECK(amount>0),
 result text, paid_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX one_active_play ON arcade_plays(customer) WHERE result IS NULL;
CREATE TABLE audit_events (
 version bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor uuid NOT NULL REFERENCES accounts,
 action text NOT NULL, diff jsonb NOT NULL, recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE FUNCTION cinema.immutable_event() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'append-only'; END; $$;
CREATE TRIGGER immutable_log BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_events FOR EACH STATEMENT EXECUTE FUNCTION cinema.immutable_event();
COMMIT;


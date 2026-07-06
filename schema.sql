-- ==============================================================================
-- LTK STORE — COMPLETE PRODUCTION SCHEMA MIGRATION
-- Version: 1.0.0
-- Generated: 2026-07-06
-- ==============================================================================
-- Applies all 25 phases of backend setup:
-- Profiles, Auth Trigger, Menu/Products, Orders, Order Items,
-- Cart, Wishlist, Addresses, Notifications, Reviews, Support Tickets,
-- Loyalty Points, Storage Buckets, Indexes, RLS Policies, Functions, Views
-- ==============================================================================

-- ─── CLEANUP (idempotent drops) ──────────────────────────────────────────────
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_order_completed ON public.orders;
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
DROP TRIGGER IF EXISTS update_addresses_updated_at ON public.addresses;
DROP TRIGGER IF EXISTS update_menu_updated_at ON public.menu;
DROP TRIGGER IF EXISTS update_cart_updated_at ON public.cart_items;
DROP TRIGGER IF EXISTS update_support_tickets_updated_at ON public.support_tickets;

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.get_user_role(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS public.handle_order_completed() CASCADE;
DROP FUNCTION IF EXISTS public.calculate_loyalty_points(uuid) CASCADE;

DROP VIEW IF EXISTS public.order_summary CASCADE;
DROP VIEW IF EXISTS public.customer_stats CASCADE;
DROP VIEW IF EXISTS public.admin_dashboard_stats CASCADE;
DROP VIEW IF EXISTS public.daily_revenue CASCADE;
DROP VIEW IF EXISTS public.monthly_revenue CASCADE;

DROP TABLE IF EXISTS public.support_ticket_replies CASCADE;
DROP TABLE IF EXISTS public.support_tickets CASCADE;
DROP TABLE IF EXISTS public.reviews CASCADE;
DROP TABLE IF EXISTS public.loyalty_points CASCADE;
DROP TABLE IF EXISTS public.coupons CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.cart_items CASCADE;
DROP TABLE IF EXISTS public.carts CASCADE;
DROP TABLE IF EXISTS public.favourites CASCADE;
DROP TABLE IF EXISTS public.addresses CASCADE;
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.reservations CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.menu CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ─── SHARED TRIGGER FUNCTION: update_updated_at_column ───────────────────────
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─── PROFILES ─────────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id           uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email        text UNIQUE NOT NULL,
  first_name   text NOT NULL DEFAULT '',
  last_name    text NOT NULL DEFAULT '',
  full_name    text GENERATED ALWAYS AS (trim(first_name || ' ' || last_name)) STORED,
  avatar_url   text,
  phone        text,
  provider     text DEFAULT 'email',
  role         text NOT NULL DEFAULT 'customer'
               CHECK (role IN ('customer', 'staff', 'manager', 'admin', 'super_admin')),
  status       text NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'disabled')),
  created_at   timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at   timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  last_login   timestamptz
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── MENU / PRODUCTS ──────────────────────────────────────────────────────────
CREATE TABLE public.menu (
  id            uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  slug          text UNIQUE,
  name          text UNIQUE NOT NULL,
  description   text,
  category      text NOT NULL DEFAULT 'starters',
  images        text[] DEFAULT '{}',
  image_url     text,
  price         numeric(12,2) NOT NULL CHECK (price >= 0),
  sale_price    numeric(12,2) CHECK (sale_price >= 0),
  stock         integer NOT NULL DEFAULT 999,
  is_available  boolean NOT NULL DEFAULT true,
  created_at    timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at    timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.menu ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_menu_updated_at
  BEFORE UPDATE ON public.menu
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── ORDERS ───────────────────────────────────────────────────────────────────
CREATE TABLE public.orders (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_number    text UNIQUE NOT NULL DEFAULT 'ORD-' || upper(substring(gen_random_uuid()::text, 1, 8)),
  subtotal        numeric(12,2) NOT NULL DEFAULT 0.00,
  shipping_fee    numeric(12,2) NOT NULL DEFAULT 0.00,
  discount        numeric(12,2) NOT NULL DEFAULT 0.00,
  tax             numeric(12,2) NOT NULL DEFAULT 0.00,
  total           numeric(12,2) NOT NULL DEFAULT 0.00,
  payment_status  text NOT NULL DEFAULT 'pending'
                  CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  payment_method  text NOT NULL DEFAULT 'card',
  order_status    text NOT NULL DEFAULT 'pending'
                  CHECK (order_status IN ('pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled', 'refunded')),
  -- Legacy status column for backward compatibility
  status          text GENERATED ALWAYS AS (order_status) STORED,
  notes           text,
  delivery_address jsonb,
  coupon_code     text,
  created_at      timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at      timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── ORDER ITEMS ──────────────────────────────────────────────────────────────
CREATE TABLE public.order_items (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id    uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  product_id  uuid REFERENCES public.menu(id) ON DELETE SET NULL,
  menu_name   text NOT NULL,
  quantity    integer NOT NULL CHECK (quantity > 0),
  unit_price  numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  price       numeric(12,2) GENERATED ALWAYS AS (unit_price) STORED,
  subtotal    numeric(12,2) GENERATED ALWAYS AS (unit_price * quantity) STORED
);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- ─── RESERVATIONS ─────────────────────────────────────────────────────────────
CREATE TABLE public.reservations (
  id               uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name             text NOT NULL,
  email            text NOT NULL,
  phone            text,
  reservation_time timestamptz NOT NULL,
  guest_count      integer NOT NULL CHECK (guest_count > 0),
  special_requests text,
  status           text NOT NULL DEFAULT 'upcoming'
                   CHECK (status IN ('upcoming', 'confirmed', 'completed', 'cancelled')),
  created_at       timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- ─── MESSAGES (CONTACT FORM) ──────────────────────────────────────────────────
CREATE TABLE public.messages (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name       text NOT NULL,
  email      text NOT NULL,
  phone      text,
  subject    text,
  message    text NOT NULL,
  status     text NOT NULL DEFAULT 'pending'
             CHECK (status IN ('pending', 'read', 'replied')),
  created_at timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- ─── ADDRESSES ────────────────────────────────────────────────────────────────
CREATE TABLE public.addresses (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  full_name       text NOT NULL DEFAULT '',
  phone           text,
  address_line1   text NOT NULL,
  address_line2   text,
  street_address  text GENERATED ALWAYS AS (address_line1) STORED,
  apartment       text GENERATED ALWAYS AS (address_line2) STORED,
  city            text NOT NULL,
  state           text GENERATED ALWAYS AS (state_province) STORED,
  state_province  text NOT NULL,
  postal_code     text NOT NULL,
  country         text NOT NULL DEFAULT 'Nigeria',
  landmark        text,
  is_default      boolean NOT NULL DEFAULT false,
  created_at      timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at      timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_addresses_updated_at
  BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── FAVOURITES / WISHLIST ────────────────────────────────────────────────────
CREATE TABLE public.favourites (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  product_id  uuid REFERENCES public.menu(id) ON DELETE CASCADE,
  menu_name   text NOT NULL,
  created_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  UNIQUE(user_id, menu_name)
);

ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;

-- ─── SHOPPING CART ────────────────────────────────────────────────────────────
CREATE TABLE public.carts (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
  created_at timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.cart_items (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  cart_id     uuid REFERENCES public.carts(id) ON DELETE CASCADE NOT NULL,
  product_id  uuid REFERENCES public.menu(id) ON DELETE CASCADE NOT NULL,
  menu_name   text NOT NULL,
  quantity    integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price  numeric(12,2) NOT NULL CHECK (unit_price >= 0),
  created_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  UNIQUE(cart_id, product_id)
);

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_cart_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── NOTIFICATIONS ────────────────────────────────────────────────────────────
CREATE TABLE public.notifications (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title      text NOT NULL,
  message    text NOT NULL,
  type       text NOT NULL DEFAULT 'info'
             CHECK (type IN ('info', 'order', 'promo', 'alert', 'system')),
  is_read    boolean NOT NULL DEFAULT false,
  link       text,
  created_at timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ─── AUDIT LOGS ───────────────────────────────────────────────────────────────
CREATE TABLE public.audit_logs (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action     text NOT NULL,
  table_name text,
  record_id  uuid,
  details    jsonb,
  ip_address text,
  created_at timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ─── REVIEWS ──────────────────────────────────────────────────────────────────
CREATE TABLE public.reviews (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL NOT NULL,
  product_id  uuid REFERENCES public.menu(id) ON DELETE CASCADE NOT NULL,
  order_id    uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  rating      integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title       text,
  comment     text,
  is_verified boolean NOT NULL DEFAULT false,
  created_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  UNIQUE(user_id, product_id, order_id)
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- ─── LOYALTY POINTS ───────────────────────────────────────────────────────────
CREATE TABLE public.loyalty_points (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  points      integer NOT NULL DEFAULT 0,
  total_earned integer NOT NULL DEFAULT 0,
  total_redeemed integer NOT NULL DEFAULT 0,
  updated_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.loyalty_points ENABLE ROW LEVEL SECURITY;

-- ─── COUPONS ──────────────────────────────────────────────────────────────────
CREATE TABLE public.coupons (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  code            text UNIQUE NOT NULL,
  description     text,
  discount_type   text NOT NULL DEFAULT 'percentage'
                  CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value  numeric(12,2) NOT NULL CHECK (discount_value > 0),
  min_order_value numeric(12,2) DEFAULT 0,
  max_uses        integer,
  used_count      integer NOT NULL DEFAULT 0,
  is_active       boolean NOT NULL DEFAULT true,
  expires_at      timestamptz,
  created_at      timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- ─── SUPPORT TICKETS ──────────────────────────────────────────────────────────
CREATE TABLE public.support_tickets (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject     text NOT NULL,
  message     text NOT NULL,
  category    text NOT NULL DEFAULT 'general'
              CHECK (category IN ('general', 'order', 'payment', 'delivery', 'refund', 'account', 'other')),
  status      text NOT NULL DEFAULT 'open'
              CHECK (status IN ('open', 'in_progress', 'waiting', 'resolved', 'closed')),
  priority    text NOT NULL DEFAULT 'normal'
              CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL,
  updated_at  timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.support_ticket_replies (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id  uuid REFERENCES public.support_tickets(id) ON DELETE CASCADE NOT NULL,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  message    text NOT NULL,
  is_staff   boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT timezone('utc', now()) NOT NULL
);

ALTER TABLE public.support_ticket_replies ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- SECURITY FUNCTIONS
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.get_user_role(p_user_id uuid)
RETURNS text AS $$
DECLARE
  u_role text;
BEGIN
  SELECT role INTO u_role FROM public.profiles WHERE id = p_user_id;
  RETURN coalesce(u_role, 'customer');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id uuid DEFAULT auth.uid())
RETURNS boolean AS $$
BEGIN
  RETURN public.get_user_role(p_user_id) IN ('admin', 'super_admin', 'manager');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ==============================================================================
-- AUTO PROFILE CREATION
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_provider text;
  v_first_name text;
  v_last_name text;
  v_avatar_url text;
  v_full_name text;
BEGIN
  -- Determine provider
  v_provider := COALESCE(
    new.raw_app_meta_data->>'provider',
    new.raw_user_meta_data->>'provider',
    'email'
  );

  -- Parse name from metadata (handles Google, Apple, and Email signups)
  v_full_name := COALESCE(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    ''
  );

  v_first_name := COALESCE(
    new.raw_user_meta_data->>'first_name',
    CASE WHEN position(' ' IN v_full_name) > 0
         THEN split_part(v_full_name, ' ', 1)
         ELSE v_full_name END,
    ''
  );

  v_last_name := COALESCE(
    new.raw_user_meta_data->>'last_name',
    CASE WHEN position(' ' IN v_full_name) > 0
         THEN trim(substring(v_full_name FROM position(' ' IN v_full_name)))
         ELSE '' END,
    ''
  );

  v_avatar_url := COALESCE(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture',
    null
  );

  INSERT INTO public.profiles (
    id, email, first_name, last_name, avatar_url, provider, role, status
  ) VALUES (
    new.id,
    COALESCE(new.email, ''),
    v_first_name,
    v_last_name,
    v_avatar_url,
    v_provider,
    'customer',
    'active'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, profiles.email),
    first_name = CASE WHEN EXCLUDED.first_name != '' THEN EXCLUDED.first_name ELSE profiles.first_name END,
    last_name = CASE WHEN EXCLUDED.last_name != '' THEN EXCLUDED.last_name ELSE profiles.last_name END,
    avatar_url = COALESCE(EXCLUDED.avatar_url, profiles.avatar_url),
    provider = EXCLUDED.provider,
    updated_at = timezone('utc', now());

  -- Initialize loyalty points record
  INSERT INTO public.loyalty_points (user_id, points, total_earned, total_redeemed)
  VALUES (new.id, 0, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- ORDER COMPLETION HANDLER
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.handle_order_completed()
RETURNS TRIGGER AS $$
DECLARE
  v_points_earned integer;
BEGIN
  -- Only process when order transitions to delivered/completed
  IF NEW.order_status IN ('delivered', 'completed') AND
     (OLD.order_status IS NULL OR OLD.order_status NOT IN ('delivered', 'completed')) AND
     NEW.user_id IS NOT NULL THEN

    -- Award loyalty points: 5 points per dollar spent
    v_points_earned := FLOOR(NEW.total * 0.05);

    INSERT INTO public.loyalty_points (user_id, points, total_earned, total_redeemed)
    VALUES (NEW.user_id, v_points_earned, v_points_earned, 0)
    ON CONFLICT (user_id) DO UPDATE SET
      points = loyalty_points.points + EXCLUDED.points,
      total_earned = loyalty_points.total_earned + EXCLUDED.total_earned,
      updated_at = timezone('utc', now());

    -- Create order notification
    INSERT INTO public.notifications (user_id, title, message, type)
    VALUES (
      NEW.user_id,
      'Order Delivered! 🎉',
      'Your order #' || NEW.order_number || ' has been delivered. Enjoy your meal!',
      'order'
    );
  END IF;

  -- Notify on status change
  IF NEW.order_status != OLD.order_status AND NEW.user_id IS NOT NULL THEN
    IF NEW.order_status = 'confirmed' THEN
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (NEW.user_id, 'Order Confirmed ✅',
        'Your order #' || NEW.order_number || ' has been confirmed and is being prepared.',
        'order');
    ELSIF NEW.order_status = 'cancelled' THEN
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (NEW.user_id, 'Order Cancelled',
        'Your order #' || NEW.order_number || ' has been cancelled.',
        'order');
    ELSIF NEW.order_status = 'shipped' THEN
      INSERT INTO public.notifications (user_id, title, message, type)
      VALUES (NEW.user_id, 'Order On the Way! 🚚',
        'Your order #' || NEW.order_number || ' is on its way to you!',
        'order');
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_order_completed
  AFTER UPDATE OF order_status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.handle_order_completed();

-- ==============================================================================
-- CALCULATE LOYALTY POINTS FUNCTION
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.calculate_loyalty_points(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  v_total_spent numeric;
  v_points integer;
BEGIN
  SELECT COALESCE(SUM(total), 0)
  INTO v_total_spent
  FROM public.orders
  WHERE user_id = p_user_id
  AND order_status IN ('delivered', 'completed')
  AND payment_status = 'paid';

  v_points := FLOOR(v_total_spent * 0.05);
  RETURN v_points;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ==============================================================================
-- VIEWS
-- ==============================================================================

-- Customer Statistics View
CREATE OR REPLACE VIEW public.customer_stats AS
SELECT
  p.id AS user_id,
  p.email,
  p.full_name,
  COUNT(DISTINCT o.id) AS total_orders,
  COALESCE(SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'refunded') THEN o.total ELSE 0 END), 0) AS total_spent,
  COALESCE(SUM(CASE WHEN o.order_status NOT IN ('cancelled', 'refunded')
                     AND EXTRACT(YEAR FROM o.created_at) = EXTRACT(YEAR FROM NOW())
                    THEN o.total ELSE 0 END), 0) AS spent_this_year,
  COALESCE(lp.points, 0) AS loyalty_points
FROM public.profiles p
LEFT JOIN public.orders o ON o.user_id = p.id
LEFT JOIN public.loyalty_points lp ON lp.user_id = p.id
GROUP BY p.id, p.email, p.full_name, lp.points;

-- Order Summary View
CREATE OR REPLACE VIEW public.order_summary AS
SELECT
  o.id,
  o.order_number,
  o.user_id,
  p.full_name AS customer_name,
  p.email AS customer_email,
  o.order_status,
  o.payment_status,
  o.payment_method,
  o.total,
  o.subtotal,
  o.shipping_fee,
  o.discount,
  o.created_at,
  o.updated_at,
  COUNT(oi.id) AS item_count
FROM public.orders o
LEFT JOIN public.profiles p ON p.id = o.user_id
LEFT JOIN public.order_items oi ON oi.order_id = o.id
GROUP BY o.id, p.full_name, p.email;

-- Daily Revenue View
CREATE OR REPLACE VIEW public.daily_revenue AS
SELECT
  DATE(created_at) AS date,
  COUNT(*) AS order_count,
  SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') THEN total ELSE 0 END) AS revenue,
  SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS successful_orders
FROM public.orders
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Monthly Revenue View
CREATE OR REPLACE VIEW public.monthly_revenue AS
SELECT
  EXTRACT(YEAR FROM created_at) AS year,
  EXTRACT(MONTH FROM created_at) AS month,
  TO_CHAR(created_at, 'Mon YYYY') AS period,
  COUNT(*) AS order_count,
  SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') THEN total ELSE 0 END) AS revenue,
  SUM(CASE WHEN order_status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS successful_orders
FROM public.orders
GROUP BY EXTRACT(YEAR FROM created_at), EXTRACT(MONTH FROM created_at), TO_CHAR(created_at, 'Mon YYYY')
ORDER BY year DESC, month DESC;

-- Admin Dashboard Stats View
CREATE OR REPLACE VIEW public.admin_dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM public.profiles WHERE role = 'customer') AS total_customers,
  (SELECT COUNT(*) FROM public.orders) AS total_orders,
  (SELECT COALESCE(SUM(total), 0) FROM public.orders WHERE order_status NOT IN ('cancelled', 'refunded')) AS total_revenue,
  (SELECT COUNT(*) FROM public.orders WHERE order_status = 'pending') AS pending_orders,
  (SELECT COUNT(*) FROM public.orders WHERE order_status = 'preparing') AS preparing_orders,
  (SELECT COUNT(*) FROM public.orders WHERE order_status IN ('delivered', 'completed')) AS completed_orders,
  (SELECT COALESCE(SUM(total), 0) FROM public.orders WHERE DATE(created_at) = CURRENT_DATE AND order_status NOT IN ('cancelled', 'refunded')) AS today_revenue,
  (SELECT COUNT(*) FROM public.orders WHERE DATE(created_at) = CURRENT_DATE) AS today_orders,
  (SELECT COUNT(*) FROM public.support_tickets WHERE status = 'open') AS open_tickets,
  (SELECT COUNT(*) FROM public.menu WHERE is_available = true) AS available_products;

-- ==============================================================================
-- INDEXES
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_order_status ON public.orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);

CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_addresses_is_default ON public.addresses(user_id, is_default);

CREATE INDEX IF NOT EXISTS idx_favourites_user_id ON public.favourites(user_id);
CREATE INDEX IF NOT EXISTS idx_favourites_product_id ON public.favourites(product_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON public.reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON public.cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON public.carts(user_id);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON public.support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status);

CREATE INDEX IF NOT EXISTS idx_menu_category ON public.menu(category);
CREATE INDEX IF NOT EXISTS idx_menu_is_available ON public.menu(is_available);
CREATE INDEX IF NOT EXISTS idx_menu_slug ON public.menu(slug);

CREATE INDEX IF NOT EXISTS idx_loyalty_user_id ON public.loyalty_points(user_id);

-- ==============================================================================
-- ROW LEVEL SECURITY POLICIES
-- ==============================================================================

-- ── PROFILES ──────────────────────────────────────────────────────────────────
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin(auth.uid()));

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin(auth.uid()));

CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE USING (public.is_admin(auth.uid()));

-- ── MENU ──────────────────────────────────────────────────────────────────────
CREATE POLICY "menu_select_all" ON public.menu
  FOR SELECT USING (true);

CREATE POLICY "menu_insert_admin" ON public.menu
  FOR INSERT WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "menu_update_admin" ON public.menu
  FOR UPDATE USING (public.is_admin(auth.uid()));

CREATE POLICY "menu_delete_admin" ON public.menu
  FOR DELETE USING (public.is_admin(auth.uid()));

-- ── ORDERS ────────────────────────────────────────────────────────────────────
CREATE POLICY "orders_select_own" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "orders_update_admin" ON public.orders
  FOR UPDATE USING (public.is_admin(auth.uid()));

-- ── ORDER ITEMS ───────────────────────────────────────────────────────────────
CREATE POLICY "order_items_select_own" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
      AND (orders.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "order_items_insert_own" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "order_items_admin" ON public.order_items
  FOR ALL USING (public.is_admin(auth.uid()));

-- ── ADDRESSES ─────────────────────────────────────────────────────────────────
CREATE POLICY "addresses_select_own" ON public.addresses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "addresses_insert_own" ON public.addresses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "addresses_update_own" ON public.addresses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "addresses_delete_own" ON public.addresses
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "addresses_admin" ON public.addresses
  FOR ALL USING (public.is_admin(auth.uid()));

-- ── FAVOURITES ────────────────────────────────────────────────────────────────
CREATE POLICY "favourites_select_own" ON public.favourites
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "favourites_insert_own" ON public.favourites
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "favourites_delete_own" ON public.favourites
  FOR DELETE USING (auth.uid() = user_id);

-- ── CARTS ─────────────────────────────────────────────────────────────────────
CREATE POLICY "carts_select_own" ON public.carts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "carts_insert_own" ON public.carts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "carts_update_own" ON public.carts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "carts_delete_own" ON public.carts
  FOR DELETE USING (auth.uid() = user_id);

-- ── CART ITEMS ────────────────────────────────────────────────────────────────
CREATE POLICY "cart_items_select_own" ON public.cart_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

CREATE POLICY "cart_items_insert_own" ON public.cart_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

CREATE POLICY "cart_items_update_own" ON public.cart_items
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

CREATE POLICY "cart_items_delete_own" ON public.cart_items
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid())
  );

-- ── NOTIFICATIONS ─────────────────────────────────────────────────────────────
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "notifications_delete_own" ON public.notifications
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "notifications_insert_admin" ON public.notifications
  FOR INSERT WITH CHECK (public.is_admin(auth.uid()) OR auth.uid() = user_id);

-- ── REVIEWS ───────────────────────────────────────────────────────────────────
CREATE POLICY "reviews_select_all" ON public.reviews
  FOR SELECT USING (true);

CREATE POLICY "reviews_insert_own_verified" ON public.reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.user_id = auth.uid()
      AND oi.product_id = reviews.product_id
      AND o.order_status IN ('delivered', 'completed')
    )
  );

CREATE POLICY "reviews_update_own" ON public.reviews
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "reviews_delete_own" ON public.reviews
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- ── RESERVATIONS ──────────────────────────────────────────────────────────────
CREATE POLICY "reservations_select_own" ON public.reservations
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "reservations_insert_anon" ON public.reservations
  FOR INSERT WITH CHECK (true);

CREATE POLICY "reservations_update_admin" ON public.reservations
  FOR UPDATE USING (public.is_admin(auth.uid()));

-- ── MESSAGES ──────────────────────────────────────────────────────────────────
CREATE POLICY "messages_insert_any" ON public.messages
  FOR INSERT WITH CHECK (true);

CREATE POLICY "messages_select_admin" ON public.messages
  FOR SELECT USING (public.is_admin(auth.uid()) OR auth.uid() = user_id);

CREATE POLICY "messages_update_admin" ON public.messages
  FOR UPDATE USING (public.is_admin(auth.uid()));

-- ── AUDIT LOGS ────────────────────────────────────────────────────────────────
CREATE POLICY "audit_logs_admin" ON public.audit_logs
  FOR ALL USING (public.is_admin(auth.uid()));

-- ── LOYALTY POINTS ────────────────────────────────────────────────────────────
CREATE POLICY "loyalty_select_own" ON public.loyalty_points
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "loyalty_update_system" ON public.loyalty_points
  FOR UPDATE USING (public.is_admin(auth.uid()));

-- ── COUPONS ───────────────────────────────────────────────────────────────────
CREATE POLICY "coupons_select_active" ON public.coupons
  FOR SELECT USING (is_active = true OR public.is_admin(auth.uid()));

CREATE POLICY "coupons_admin" ON public.coupons
  FOR ALL USING (public.is_admin(auth.uid()));

-- ── SUPPORT TICKETS ───────────────────────────────────────────────────────────
CREATE POLICY "support_tickets_select_own" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "support_tickets_insert_auth" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "support_tickets_update_admin" ON public.support_tickets
  FOR UPDATE USING (public.is_admin(auth.uid()) OR auth.uid() = user_id);

-- ── SUPPORT TICKET REPLIES ────────────────────────────────────────────────────
CREATE POLICY "ticket_replies_select" ON public.support_ticket_replies
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = support_ticket_replies.ticket_id
      AND (st.user_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );

CREATE POLICY "ticket_replies_insert" ON public.support_ticket_replies
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND (
      is_staff = false OR public.is_admin(auth.uid())
    )
  );

-- ==============================================================================
-- STORAGE BUCKETS (via SQL insertion into storage schema)
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('products', 'products', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('banners', 'banners', true, 20971520, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('logos', 'logos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit;

-- Storage RLS Policies
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "avatars_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars' AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "products_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'products');

CREATE POLICY "products_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'products' AND public.is_admin(auth.uid())
  );

CREATE POLICY "products_admin_manage" ON storage.objects
  FOR ALL USING (
    bucket_id IN ('products', 'banners', 'logos') AND public.is_admin(auth.uid())
  );

CREATE POLICY "banners_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'banners');

CREATE POLICY "logos_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'logos');

-- ==============================================================================
-- SEED DATA: Menu Items
-- ==============================================================================

INSERT INTO public.menu (name, slug, description, category, price, is_available) VALUES
  ('Asun', 'asun', 'Spicy peppered goat meat, a Nigerian favourite', 'mains', 4500.00, true),
  ('Concoction Rice', 'concoction-rice', 'A hearty one-pot Nigerian rice dish with assorted proteins', 'mains', 3500.00, true),
  ('Fried Yam & Sauce', 'fried-yam-sauce', 'Crispy fried yam served with a rich pepper sauce', 'starters', 2000.00, true),
  ('Asun Pasta', 'asun-pasta', 'Italian pasta fused with Nigerian spiced goat meat', 'mains', 4000.00, true),
  ('Refreshed Zobo (2L)', 'zobo-2l', 'Chilled hibiscus drink, lightly spiced (2 litres)', 'drinks', 1800.00, true),
  ('Refreshed Zobo (4L)', 'zobo-4l', 'Chilled hibiscus drink, lightly spiced (4 litres)', 'drinks', 3200.00, true),
  ('Tropical Zobo (2L)', 'tropical-zobo-2l', 'Tropical fruit-infused zobo drink (2 litres)', 'drinks', 2000.00, true),
  ('Tropical Zobo (4L)', 'tropical-zobo-4l', 'Tropical fruit-infused zobo drink (4 litres)', 'drinks', 3600.00, true),
  ('Asun Party Tray (Small)', 'asun-tray-small', 'Perfect for small gatherings, peppered goat meat tray', 'party-packs', 15000.00, true),
  ('Asun Party Tray (Large)', 'asun-party-tray', 'Generous serving for large events and celebrations', 'party-packs', 30000.00, true)
ON CONFLICT (name) DO NOTHING;

-- ==============================================================================
-- SAMPLE COUPON
-- ==============================================================================

INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_value, is_active)
VALUES ('WELCOME10', '10% off your first order', 'percentage', 10, 1000, true)
ON CONFLICT (code) DO NOTHING;

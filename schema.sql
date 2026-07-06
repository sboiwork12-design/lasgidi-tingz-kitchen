-- ─── CLEANUP ─────────────────────────────────────────────────────────────────
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.get_user_role(uuid);
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.favourites CASCADE;
DROP TABLE IF EXISTS public.addresses CASCADE;
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.reservations CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.menu CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ─── MENU ────────────────────────────────────────────────────────────────────
CREATE TABLE public.menu (
  id            uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name          text UNIQUE NOT NULL,
  price         numeric NOT NULL CHECK (price >= 0),
  category      text NOT NULL DEFAULT 'starters',
  description   text,
  is_available  boolean NOT NULL DEFAULT true,
  created_at    timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Menu
ALTER TABLE public.menu ENABLE ROW LEVEL SECURITY;

-- ─── PROFILES ────────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id           uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  email        text UNIQUE NOT NULL,
  first_name   text NOT NULL DEFAULT '',
  last_name    text NOT NULL DEFAULT '',
  avatar_url   text,
  phone        text,
  role         text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'staff', 'manager', 'admin', 'super_admin')),
  status       text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at   timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at   timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_login   timestamp with time zone
);

-- Enable RLS on Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ─── ORDERS ─────────────────────────────────────────────────────────────────
CREATE TABLE public.orders (
  id             uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'preparing', 'ready', 'delivered', 'cancelled')),
  notes          text,
  payment_method text NOT NULL DEFAULT 'card',
  tax            numeric NOT NULL DEFAULT 0.00,
  subtotal       numeric NOT NULL DEFAULT 0.00,
  total          numeric NOT NULL DEFAULT 0.00,
  created_at     timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at     timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Orders
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- ─── ORDER ITEMS ─────────────────────────────────────────────────────────────
CREATE TABLE public.order_items (
  id            uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id      uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  menu_name     text NOT NULL,
  quantity      integer NOT NULL CHECK (quantity > 0),
  price         numeric NOT NULL CHECK (price >= 0),
  subtotal      numeric NOT NULL CHECK (subtotal >= 0)
);

-- Enable RLS on Order Items
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- ─── RESERVATIONS ────────────────────────────────────────────────────────────
CREATE TABLE public.reservations (
  id               uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name             text NOT NULL,
  email            text NOT NULL,
  phone            text,
  reservation_time timestamp with time zone NOT NULL,
  guest_count      integer NOT NULL CHECK (guest_count > 0),
  special_requests text,
  status           text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed', 'cancelled')),
  created_at       timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Reservations
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

-- ─── MESSAGES (CONTACT FORM) ─────────────────────────────────────────────────
CREATE TABLE public.messages (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name       text NOT NULL,
  email      text NOT NULL,
  phone      text,
  subject    text,
  message    text NOT NULL,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'read', 'replied')),
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Messages
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- ─── ADDRESSES ───────────────────────────────────────────────────────────────
CREATE TABLE public.addresses (
  id             uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  address_line1  text NOT NULL,
  address_line2  text,
  city           text NOT NULL,
  state_province text NOT NULL,
  postal_code    text NOT NULL,
  country        text NOT NULL DEFAULT 'Canada',
  is_default     boolean NOT NULL DEFAULT false,
  created_at     timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Addresses
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

-- ─── FAVOURITES ──────────────────────────────────────────────────────────────
CREATE TABLE public.favourites (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  menu_name  text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(user_id, menu_name)
);

-- Enable RLS on Favourites
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;

-- ─── AUDIT LOGS ──────────────────────────────────────────────────────────────
CREATE TABLE public.audit_logs (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action     text NOT NULL,
  details    jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Audit Logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ─── NOTIFICATIONS ───────────────────────────────────────────────────────────
CREATE TABLE public.notifications (
  id         uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title      text NOT NULL,
  message    text NOT NULL,
  is_read    boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on Notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;


-- ─── SECURITY HELPER FUNCTIONS ───────────────────────────────────────────────

-- SECURITY DEFINER function to bypass RLS recursion on public.profiles
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text AS $$
DECLARE
  u_role text;
BEGIN
  SELECT role INTO u_role FROM public.profiles WHERE id = user_id;
  RETURN coalesce(u_role, 'customer');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ─── ROW LEVEL SECURITY POLICIES ─────────────────────────────────────────────

-- Profiles Policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins/Managers can view all profiles" ON public.profiles
  FOR SELECT USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

CREATE POLICY "Admins/Super_Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (public.get_user_role(auth.uid()) IN ('admin', 'super_admin'));

-- Orders Policies
CREATE POLICY "Users can view own orders" ON public.orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own orders" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins/Managers can view all orders" ON public.orders
  FOR SELECT USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

CREATE POLICY "Admins/Managers can update all orders" ON public.orders
  FOR UPDATE USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

-- Order Items Policies
CREATE POLICY "Users can view own order items" ON public.order_items
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own order items" ON public.order_items
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()
  ));

CREATE POLICY "Admins/Managers can view all order items" ON public.order_items
  FOR SELECT USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

CREATE POLICY "Admins/Managers can manage all order items" ON public.order_items
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

-- Reservations Policies
CREATE POLICY "Users can view own reservations" ON public.reservations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone can create reservations" ON public.reservations
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins/Managers can view and manage all reservations" ON public.reservations
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

-- Messages Policies
CREATE POLICY "Anyone can submit contact messages" ON public.messages
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins/Managers can view and manage contact messages" ON public.messages
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));

-- Addresses Policies
CREATE POLICY "Users can view own addresses" ON public.addresses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own addresses" ON public.addresses
  FOR ALL USING (auth.uid() = user_id);

-- Favourites Policies
CREATE POLICY "Users can view own favourites" ON public.favourites
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own favourites" ON public.favourites
  FOR ALL USING (auth.uid() = user_id);

-- Audit Logs Policies
CREATE POLICY "Admins can view and create audit logs" ON public.audit_logs
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'super_admin'));

-- Notifications Policies
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);


-- Menu Policies
CREATE POLICY "Anyone can view menu" ON public.menu
  FOR SELECT USING (true);

CREATE POLICY "Admins/Managers can manage menu" ON public.menu
  FOR ALL USING (public.get_user_role(auth.uid()) IN ('admin', 'manager', 'super_admin'));


-- ─── AUTOMATIC PROFILE CREATION TRIGGER ─────────────────────────────────────

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, avatar_url, role, status)
  VALUES (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', null),
    'customer',
    'active'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

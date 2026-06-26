-- 03-policies.sql

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_vendor() RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'vendor');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_vendor_id() RETURNS UUID AS $$
DECLARE
    v_id UUID;
BEGIN
    SELECT id INTO v_id FROM vendors WHERE profile_id = auth.uid();
    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles
CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can manage all profiles" ON profiles FOR ALL USING (is_admin());

-- Store Settings (Allow first insert if empty)
CREATE POLICY "Store settings are viewable by everyone" ON store_settings FOR SELECT USING (true);
CREATE POLICY "Allow first insert" ON store_settings FOR INSERT WITH CHECK (NOT EXISTS (SELECT 1 FROM store_settings));
CREATE POLICY "Admins can update store settings" ON store_settings FOR UPDATE USING (is_admin());

-- Catalog (Public Read)
CREATE POLICY "Categories viewable by everyone" ON categories FOR SELECT USING (true);
CREATE POLICY "Admins manage categories" ON categories FOR ALL USING (is_admin());

CREATE POLICY "Products viewable by everyone" ON products FOR SELECT USING (status = 'active' AND deleted_at IS NULL);
CREATE POLICY "Admins manage products" ON products FOR ALL USING (is_admin());

CREATE POLICY "Product images viewable by everyone" ON product_images FOR SELECT USING (true);
CREATE POLICY "Admins manage product images" ON product_images FOR ALL USING (is_admin());

CREATE POLICY "Product variants viewable by everyone" ON product_variants FOR SELECT USING (true);
CREATE POLICY "Admins manage product variants" ON product_variants FOR ALL USING (is_admin());

-- Vendors (Public Read active vendors)
CREATE POLICY "Vendors viewable by everyone" ON vendors FOR SELECT USING (status = 'approved');
CREATE POLICY "Vendor can view their own profile" ON vendors FOR SELECT USING (profile_id = auth.uid());
CREATE POLICY "Vendor can update their own profile" ON vendors FOR UPDATE USING (profile_id = auth.uid());
CREATE POLICY "Vendor can insert their profile" ON vendors FOR INSERT WITH CHECK (profile_id = auth.uid());
CREATE POLICY "Admins manage vendors" ON vendors FOR ALL USING (is_admin());

-- Vendor Products
CREATE POLICY "Active vendor products viewable by everyone" ON vendor_products FOR SELECT USING (status = 'active');
CREATE POLICY "Vendors manage their own products" ON vendor_products FOR ALL USING (vendor_id = get_vendor_id());
CREATE POLICY "Admins manage all vendor products" ON vendor_products FOR ALL USING (is_admin());

-- Vendor Wallets, Documents, Bank, Payouts (Private to vendor and admin)
CREATE POLICY "Vendors view own wallet" ON vendor_wallets FOR SELECT USING (vendor_id = get_vendor_id());
CREATE POLICY "Admins manage wallets" ON vendor_wallets FOR ALL USING (is_admin());

CREATE POLICY "Vendors manage own documents" ON vendor_documents FOR ALL USING (vendor_id = get_vendor_id());
CREATE POLICY "Admins manage documents" ON vendor_documents FOR ALL USING (is_admin());

CREATE POLICY "Vendors manage own bank accounts" ON vendor_bank_accounts FOR ALL USING (vendor_id = get_vendor_id());
CREATE POLICY "Admins manage bank accounts" ON vendor_bank_accounts FOR ALL USING (is_admin());

CREATE POLICY "Vendors view own payouts" ON vendor_payouts FOR SELECT USING (vendor_id = get_vendor_id());
CREATE POLICY "Vendors request own payouts" ON vendor_payouts FOR INSERT WITH CHECK (vendor_id = get_vendor_id());
CREATE POLICY "Admins manage payouts" ON vendor_payouts FOR ALL USING (is_admin());

-- Customer Private Data (Addresses, Cart, Wishlist, Orders)
CREATE POLICY "Users manage own addresses" ON addresses FOR ALL USING (user_id = auth.uid());
CREATE POLICY "Users manage own cart" ON cart_items FOR ALL USING (user_id = auth.uid() OR session_id = current_setting('request.jwt.claims', true)::json->>'session_id');
CREATE POLICY "Users manage own wishlist" ON wishlist FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users view own orders" ON orders FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users insert own orders" ON orders FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admins view all orders" ON orders FOR SELECT USING (is_admin());

-- Vendor Orders
CREATE POLICY "Vendors view own orders" ON vendor_orders FOR SELECT USING (vendor_id = get_vendor_id());
CREATE POLICY "Vendors update own orders" ON vendor_orders FOR UPDATE USING (vendor_id = get_vendor_id());
CREATE POLICY "Admins view all vendor orders" ON vendor_orders FOR SELECT USING (is_admin());

CREATE POLICY "Users view own order items" ON order_items FOR SELECT USING (order_id IN (SELECT id FROM orders WHERE user_id = auth.uid()));
CREATE POLICY "Vendors view own order items" ON order_items FOR SELECT USING (vendor_order_id IN (SELECT id FROM vendor_orders WHERE vendor_id = get_vendor_id()));

-- Payments
CREATE POLICY "Users view own payments" ON payments FOR SELECT USING (order_id IN (SELECT id FROM orders WHERE user_id = auth.uid()));
CREATE POLICY "Admins view all payments" ON payments FOR SELECT USING (is_admin());
-- NOTE: Insert/Update to payments is strictly via service_role

-- Reviews
CREATE POLICY "Reviews viewable by everyone" ON reviews FOR SELECT USING (true);
CREATE POLICY "Users insert own reviews" ON reviews FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users update own reviews" ON reviews FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Users delete own reviews" ON reviews FOR DELETE USING (user_id = auth.uid());

-- Storage Policies
-- Assuming buckets: 'store-assets', 'product-images', 'avatars', 'vendor-documents'
-- Avatars
CREATE POLICY "Avatar images are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Users can upload own avatar." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Store Assets
CREATE POLICY "Store assets are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'store-assets');
CREATE POLICY "Admins manage store assets." ON storage.objects FOR ALL USING (bucket_id = 'store-assets' AND is_admin());

-- Product Images
CREATE POLICY "Product images are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
CREATE POLICY "Admins manage product images." ON storage.objects FOR ALL USING (bucket_id = 'product-images' AND is_admin());
CREATE POLICY "Vendors manage product images." ON storage.objects FOR ALL USING (bucket_id = 'product-images' AND is_vendor());

-- Vendor Documents
CREATE POLICY "Vendor documents viewable by vendor and admin" ON storage.objects FOR SELECT USING (bucket_id = 'vendor-documents' AND (is_admin() OR (storage.foldername(name))[1] = auth.uid()::text));
CREATE POLICY "Vendors upload own documents." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'vendor-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

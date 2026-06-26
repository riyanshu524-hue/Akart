-- 02-functions.sql

-- Timestamp trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply timestamp triggers
CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER set_vendors_updated_at BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER set_vendor_wallets_updated_at BEFORE UPDATE ON vendor_wallets FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER set_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER set_vendor_orders_updated_at BEFORE UPDATE ON vendor_orders FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER set_vendor_products_updated_at BEFORE UPDATE ON vendor_products FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Search Vector Trigger
CREATE OR REPLACE FUNCTION products_search_vector_trigger()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector = setweight(to_tsvector('english', coalesce(NEW.name, '')), 'A') ||
                        setweight(to_tsvector('english', coalesce(NEW.description, '')), 'B');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_products_search_vector BEFORE INSERT OR UPDATE ON products FOR EACH ROW EXECUTE FUNCTION products_search_vector_trigger();

-- First user becomes admin trigger
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_count INT;
BEGIN
    SELECT count(*) INTO user_count FROM profiles;
    INSERT INTO profiles (id, email, role, full_name)
    VALUES (NEW.id, NEW.email, CASE WHEN user_count = 0 THEN 'admin' ELSE 'customer' END, NEW.raw_user_meta_data->>'full_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Order number generator (e.g. ORD-20231025-ABCD)
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.order_number := 'ORD-' || to_char(NOW(), 'YYYYMMDD') || '-' || upper(substring(md5(random()::text) from 1 for 6));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_order_number BEFORE INSERT ON orders FOR EACH ROW EXECUTE FUNCTION generate_order_number();

-- RPC: Increment search term
CREATE OR REPLACE FUNCTION increment_search_term(search_query TEXT)
RETURNS void AS $$
BEGIN
    INSERT INTO search_terms (term, count)
    VALUES (lower(search_query), 1)
    ON CONFLICT (term) DO UPDATE SET count = search_terms.count + 1, last_searched_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC: Record product view
CREATE OR REPLACE FUNCTION record_product_view(p_id UUID)
RETURNS void AS $$
BEGIN
    INSERT INTO product_views (product_id, count)
    VALUES (p_id, 1)
    ON CONFLICT (product_id) DO UPDATE SET count = product_views.count + 1, last_viewed_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Analytics RPCs for Admin Dashboard
CREATE OR REPLACE FUNCTION admin_dashboard_stats()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_revenue', COALESCE((SELECT SUM(amount) FROM payments WHERE status = 'captured'), 0),
        'total_orders', (SELECT COUNT(*) FROM orders WHERE status != 'cancelled'),
        'total_customers', (SELECT COUNT(*) FROM profiles WHERE role = 'customer'),
        'total_vendors', (SELECT COUNT(*) FROM vendors WHERE status = 'approved')
    ) INTO result;
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION admin_revenue_chart()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_agg(row_to_json(t)) INTO result
    FROM (
        SELECT date_trunc('day', created_at) AS date, SUM(amount) as revenue
        FROM payments
        WHERE status = 'captured' AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY date_trunc('day', created_at)
        ORDER BY date_trunc('day', created_at)
    ) t;
    RETURN COALESCE(result, '[]'::json);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Vendor Analytics RPC
CREATE OR REPLACE FUNCTION vendor_dashboard_stats(v_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_revenue', COALESCE((SELECT lifetime_earnings FROM vendor_wallets WHERE vendor_id = v_id), 0),
        'pending_balance', COALESCE((SELECT pending_balance FROM vendor_wallets WHERE vendor_id = v_id), 0),
        'total_orders', (SELECT COUNT(*) FROM vendor_orders WHERE vendor_id = v_id AND status != 'cancelled'),
        'active_products', (SELECT COUNT(*) FROM vendor_products WHERE vendor_id = v_id AND status = 'active')
    ) INTO result;
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION vendor_revenue_chart(v_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_agg(row_to_json(t)) INTO result
    FROM (
        SELECT date_trunc('day', created_at) AS date, SUM(total) as revenue
        FROM vendor_orders
        WHERE vendor_id = v_id AND status IN ('processing', 'shipped', 'delivered') AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY date_trunc('day', created_at)
        ORDER BY date_trunc('day', created_at)
    ) t;
    RETURN COALESCE(result, '[]'::json);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC: Add pending balance to vendor wallet
CREATE OR REPLACE FUNCTION add_vendor_pending_balance(v_id UUID, amt NUMERIC)
RETURNS void AS $$
BEGIN
    INSERT INTO vendor_wallets (vendor_id, pending_balance)
    VALUES (v_id, amt)
    ON CONFLICT (vendor_id) DO UPDATE SET pending_balance = vendor_wallets.pending_balance + amt;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC: Decrement product stock
CREATE OR REPLACE FUNCTION decrement_stock(vp_id UUID, qty INTEGER)
RETURNS void AS $$
BEGIN
    UPDATE vendor_products SET stock = GREATEST(stock - qty, 0) WHERE id = vp_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

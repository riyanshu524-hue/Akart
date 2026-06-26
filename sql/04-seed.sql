-- 04-seed.sql
-- Run this AFTER user has completed the setup wizard to create initial configuration, or for testing.

INSERT INTO categories (name, slug, description) VALUES
('Electronics', 'electronics', 'Gadgets and electronic devices'),
('Clothing', 'clothing', 'Apparel and fashion'),
('Home & Kitchen', 'home-kitchen', 'Home appliances and decor')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO coupons (code, discount_type, discount_value, min_order, max_uses) VALUES
('WELCOME10', 'percentage', 10.00, 500.00, 100),
('FLAT50', 'fixed', 50.00, 1000.00, 50)
ON CONFLICT (code) DO NOTHING;

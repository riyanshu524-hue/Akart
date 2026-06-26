# Security Architecture

## 1. Zero Trust Client
The client-side JavaScript never calculates final prices or marks orders as paid.
When a user clicks checkout:
- The serverless function `/api/create-order` reads the cart.
- It queries the database using `service_role` to fetch the true prices from `vendor_products`.
- It calculates the total and creates the Razorpay intent.

## 2. Webhook Verification
Payment confirmation is strictly handled via `/api/verify-payment` and `/api/razorpay-webhook`.
These functions use cryptographic signatures (`crypto.timingSafeEqual`) to verify payloads directly from Razorpay.

## 3. RLS (Row Level Security)
Supabase enforces security at the database layer.
- `policies.sql` ensures users can only read/write their own data (e.g., `cart_items`, `orders`).
- Vendors can only modify their own `vendor_products` and `vendor_orders`.
- The `service_role` bypasses RLS for system operations (like updating wallets on payment success).

## 4. XSS & Headers
- `utils.js` provides an `escapeHTML` function used before injecting dynamic data.
- `vercel.json` enforces strict security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and strict `Permissions-Policy`.

# Architecture

## Core Stack
- **Frontend**: HTML5, CSS3 (Vanilla, CSS Variables for branding), Vanilla JS (ES6+).
- **Backend/DB**: Supabase (PostgreSQL, Auth, Storage, Edge Functions / REST).
- **Serverless**: Vercel Serverless Functions (Node.js) for sensitive operations (Payments, Emails).
- **Payments**: Razorpay.

## Security Invariants
1. **Zero Trust Client**: Payments are verified strictly server-side.
2. **RLS (Row Level Security)**: Strict default deny. Users access only their own data. Vendors access only their own products and orders.
3. **Service Role Isolation**: Operations like updating order payment status, adjusting wallets, and calculating commissions are restricted to the service role.
4. **XSS Protection**: All user input is sanitized.

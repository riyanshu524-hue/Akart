# Setup Guide

1. Clone the repository.
2. Ensure you have Node.js 18+ installed.
3. Run `npm install` to install dependencies.
4. Duplicate `.env.example` to `.env` and fill in the values (see `supabase-setup.md` and `razorpay-setup.md`).
5. Run `npm run generate-env` to create the client-side config in `assets/js/env.js`.
6. Use `vercel dev` or simply serve the directory via any HTTP server (if not using serverless functions locally).
   - Note: Serverless functions (`/api/*`) require `vercel dev`.
7. Once running, go to `/setup` in your browser to complete the store configuration and create the admin account.
8. Follow `deployment-guide.md` for production deployment.

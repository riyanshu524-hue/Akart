# Deployment Guide

This project is optimized for [Vercel](https://vercel.com).

1. Push your code to GitHub.
2. Import the project in Vercel.
3. Ensure the Build Command is `npm run generate-env` or left default if you run it locally and commit `env.js`.
4. Add ALL your `.env` variables to Vercel's Environment Variables section:
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `PUBLIC_RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
   - `PUBLIC_SITE_URL` (Your Vercel deployment URL)
   - `PUBLIC_STORE_NAME`
5. Deploy! Vercel will automatically host the static files and map `/api/*` to the serverless functions in the `api/` folder.

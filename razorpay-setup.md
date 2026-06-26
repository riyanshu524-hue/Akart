# Razorpay Setup

1. Create an account at [Razorpay](https://razorpay.com).
2. Generate API Keys in Test Mode.
3. Paste the `Key Id` and `Key Secret` into your `.env` as `PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
4. Setup a Webhook in Razorpay:
   - URL: `https://your-vercel-domain.vercel.app/api/razorpay-webhook`
   - Events: `payment.captured`, `payment.failed`, `payment.authorized`
   - Secret: Choose a strong random string.
5. Paste the webhook secret into your `.env` as `RAZORPAY_WEBHOOK_SECRET`.

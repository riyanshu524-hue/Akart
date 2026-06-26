const fs = require('fs');
const path = require('path');

// Read from process.env or .env file (for local dev)
const env = {
  SUPABASE_URL: process.env.PUBLIC_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.PUBLIC_SUPABASE_ANON_KEY || '',
  RAZORPAY_KEY_ID: process.env.PUBLIC_RAZORPAY_KEY_ID || '',
  SITE_URL: process.env.PUBLIC_SITE_URL || '',
  STORE_NAME: process.env.PUBLIC_STORE_NAME || 'MyStore',
  PAYMENT_MODE: process.env.PUBLIC_PAYMENT_MODE || 'test'
};

const fileContent = `// Auto-generated. Do not edit directly.
export const ENV = ${JSON.stringify(env, null, 2)};
`;

const outputPath = path.join(__dirname, '../assets/js/env.js');
fs.writeFileSync(outputPath, fileContent);
console.log('Environment variables generated successfully at assets/js/env.js');

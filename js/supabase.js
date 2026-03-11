// ============================================================
// Supabase Configuration
// ============================================================
// 1. Go to https://supabase.com and create a free project
// 2. Go to Settings → API
// 3. Copy your Project URL and anon/public key below

const SUPABASE_URL = 'https://pmrqcxbluelcifsyfxof.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBtcnFjeGJsdWVsY2lmc3lmeG9mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNjY1ODEsImV4cCI6MjA4ODg0MjU4MX0.ZeXSVWHtHq6Df6CZLlQMx135PZpuQ92RxKpyjyUyHvE';

export const DEMO_MODE = SUPABASE_URL === 'YOUR_SUPABASE_URL';

let supabase = null;
if (!DEMO_MODE) {
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

export default supabase;

// The Content-Security-Policy every demo and sample page is served with (apps/api/src/server.ts uses it, and so
// do the sample-form test and scripts/serve-public.ts, so local checks behave exactly like the live site).
// sandbox allow-scripts allow-forms: a page's own script runs and its forms fire their submit event (the script
// shows the confirmation); form-action 'none' still stops any form from being sent anywhere, connect-src 'none'
// stops fetches, and the sandbox gives no same-origin storage.
export const DEMO_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; " +
  "connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'self'; sandbox allow-scripts allow-forms";

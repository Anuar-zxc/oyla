// Public values: the Supabase URL and publishable (anon) key are meant to ship to the browser.
// Row Level Security in the database is what protects the data.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://xwtsspsbwqmtksuzziba.supabase.co";
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh3dHNzcHNid3FtdGtzdXp6aWJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4MjcxNTksImV4cCI6MjExMjQwMzE1OX0.3W-QeluME8U3dOuy4H3ZkDwhVCoGNMD044OeLOvYD1Y";
export const BOT_USERNAME = process.env.NEXT_PUBLIC_BOT_USERNAME || "oyla_ass_bot";
export const FUNCTIONS_URL = `${SUPABASE_URL}/functions/v1`;

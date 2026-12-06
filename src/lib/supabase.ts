import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string;

const tablePrefix =
  (import.meta.env.VITE_TABLE_PREFIX as string | undefined) ??
  (import.meta.env.DEV ? 'dev_' : '');

export const TABLES = {
  trackers: `${tablePrefix}trackers`,
  dailyLogs: `${tablePrefix}daily_logs`,
} as const;

export const isDevDatabase = tablePrefix === 'dev_';

export const supabase = createClient(supabaseUrl, supabaseKey);
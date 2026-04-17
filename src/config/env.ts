import { SUPABASE_URL, SUPABASE_ANON_KEY, MAPLIBRE_STYLE_URL } from '@env';

export const ENV = {
  SUPABASE_URL: SUPABASE_URL || 'https://your-project.supabase.co',
  SUPABASE_ANON_KEY: SUPABASE_ANON_KEY || 'your-anon-key',
  MAPLIBRE_STYLE_URL: MAPLIBRE_STYLE_URL || 'https://api.maptiler.com/maps/streets-v2/style.json?key=YOUR_KEY',
};

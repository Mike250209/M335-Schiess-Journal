import { env } from './env';

export const environment = {
  production: true,
  supabaseUrl: env.supabaseUrl,
  supabaseKey: env.supabaseKey,
};

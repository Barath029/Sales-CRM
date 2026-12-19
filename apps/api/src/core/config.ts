import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from apps/api/.env in local development when available
if (!process.env.VERCEL && typeof __dirname !== 'undefined') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}
dotenv.config();

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `[Config] Missing required environment variable "${name}". Set it in apps/api/.env (see apps/api/.env.example).`
    );
  }
  return value;
}

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: requireEnv('DATABASE_URL'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  supabase: {
    url: process.env.SUPABASE_URL?.trim() || '',
    anonKey: process.env.SUPABASE_ANON_KEY?.trim() || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
  },
  seedAdmin: {
    email: process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() || '',
    password: process.env.SEED_ADMIN_PASSWORD?.trim() || '',
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY?.trim() || '',
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
  },
};

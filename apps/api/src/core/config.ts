import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  jwtSecret: process.env.JWT_SECRET || 'crm-super-secret-jwt-key-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres@127.0.0.1:5432/crm_dev',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

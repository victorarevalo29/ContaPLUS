import dotenv from 'dotenv';

const isTest = process.env.NODE_ENV === 'test';
if (!isTest) {
  dotenv.config();
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: process.env.PORT ? Number(process.env.PORT) : 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/contaplus',
  jwtSecret: process.env.JWT_SECRET || 'development-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  defaultVatPercentage: process.env.DEFAULT_VAT_PERCENTAGE
    ? Number(process.env.DEFAULT_VAT_PERCENTAGE)
    : 12,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173'
};

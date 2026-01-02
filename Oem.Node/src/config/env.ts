import dotenv from 'dotenv';

dotenv.config();

const number = (value: string | undefined, fallback: number) => {
  const parsed = value ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  port: number(process.env.PORT, 5005),
  mongoUri: process.env.MONGO_URI ?? 'mongodb://localhost:27017/oem',
  schedulingBaseUrl: process.env.SCHEDULING_BASE_URL ?? 'http://localhost:5182',
  backendApiUrl: process.env.BACKEND_API_URL ?? 'http://localhost:5000/api',
  logLevel: process.env.LOG_LEVEL ?? 'info'
};

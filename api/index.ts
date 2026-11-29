import dotenv from 'dotenv';
import { createDefaultApp } from '../backend/src/app';

dotenv.config();

const { app } = createDefaultApp();

/** Thin Vercel serverless Express handler delegating API requests to the backend app. */
export default app;

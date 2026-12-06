import { Router } from 'express';
import { RequireAuth } from '../../middleware/auth.middleware.js';
import { GetPrivateFile } from './storage.handlers.js';

export const privateFileRouter = Router();

privateFileRouter.get('/*filePath', RequireAuth, GetPrivateFile);

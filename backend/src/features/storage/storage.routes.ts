import { Router } from 'express';
import { RequireAuth } from '../../middleware/auth.middleware.js';
import { GetPrivateFile, GetPublicFile } from './storage.handlers.js';

export const privateFileRouter = Router();

privateFileRouter.get('/*filePath', RequireAuth, GetPrivateFile);

export const publicFileRouter = Router();

publicFileRouter.get('/*filePath', GetPublicFile);

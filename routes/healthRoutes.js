import { Router } from 'express';
import { getDatabaseStatus } from '../config/config.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    database: getDatabaseStatus(),
  });
});

export default router;

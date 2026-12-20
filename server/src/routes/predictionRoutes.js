import { Router } from 'express';
import { getPredictionHistory, runEtaPrediction } from '../controllers/predictionController.js';

const router = Router();

router.get('/history', getPredictionHistory);
router.post('/eta', runEtaPrediction);

export default router;

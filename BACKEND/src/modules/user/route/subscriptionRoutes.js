import express from 'express';
import { 
    getUserSubscription, 
    updateSubscriptionPlan, 
    cancelSubscription, 
    pauseSubscription,
    getAllPackages 
} from '../controllers/subscriptionController.js';
import { verifyToken } from '../../../middlewares/tokenVerification.js';

const router = express.Router();

// Get all available packages (public route)
router.get('/packages', getAllPackages);

// Protected routes - require authentication
router.get('/my-subscription', verifyToken, getUserSubscription);
router.put('/update-plan', verifyToken, updateSubscriptionPlan);
router.post('/cancel', verifyToken, cancelSubscription);
router.post('/pause', verifyToken, pauseSubscription);

export default router;

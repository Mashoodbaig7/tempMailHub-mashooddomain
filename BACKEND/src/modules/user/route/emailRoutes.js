import express from 'express';
import { 
    createTempEmail, 
    getUserEmails, 
    getEmail,
    deleteEmail,
    refreshEmail,
    getEmailInbox,
    addMessageToInbox,
    markMessageAsRead,
    deleteMessage,
    checkRateLimit,
    getUsageStats
} from '../controllers/emailController.js';
import { verifyToken } from '../../../middlewares/tokenVerification.js';

const router = express.Router();

// Rate limit routes (can be accessed without auth)
router.get('/rate-limit/check', checkRateLimit);
router.get('/rate-limit/stats', getUsageStats);

// All routes below require authentication
router.post('/create', createTempEmail); // Modified to support both auth and non-auth
router.get('/all', verifyToken, getUserEmails);
router.get('/:emailId', verifyToken, getEmail);
router.delete('/:emailId', verifyToken, deleteEmail);
router.post('/:emailId/refresh', verifyToken, refreshEmail);

// Inbox management
router.get('/:emailId/inbox', verifyToken, getEmailInbox);
router.post('/:emailId/inbox/add', verifyToken, addMessageToInbox); // For testing
router.put('/:emailId/inbox/:messageId/read', verifyToken, markMessageAsRead);
router.delete('/:emailId/inbox/:messageId', verifyToken, deleteMessage);

export default router;

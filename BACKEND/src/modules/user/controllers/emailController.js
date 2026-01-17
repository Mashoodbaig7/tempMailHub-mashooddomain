import emailService from '../services/emailService.js';
import rateLimitService from '../services/rateLimitService.js';
import subscriptionService from '../services/subscriptionService.js';

// Check rate limit before generating email
export const checkRateLimit = async (req, res) => {
    try {
        const userId = req.user?.userId || null;
        const sessionId = req.headers['x-session-id'] || req.sessionID || 'anonymous';
        
        let userPlan = 'Anonymous';
        if (userId) {
            const subscription = await subscriptionService.getUserSubscription(userId);
            userPlan = subscription.currentPlan;
        }

        const rateLimitStatus = await rateLimitService.canGenerateEmail(userId, sessionId, userPlan);
        
        res.status(200).json({
            success: true,
            data: rateLimitStatus
        });
    } catch (error) {
        console.error('Check rate limit error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to check rate limit'
        });
    }
};

// Get usage stats
export const getUsageStats = async (req, res) => {
    try {
        const userId = req.user?.userId || null;
        const sessionId = req.headers['x-session-id'] || req.sessionID || 'anonymous';
        
        let userPlan = 'Anonymous';
        if (userId) {
            const subscription = await subscriptionService.getUserSubscription(userId);
            userPlan = subscription.currentPlan;
        }

        const stats = await rateLimitService.getUserUsageStats(userId, sessionId, userPlan);
        
        res.status(200).json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Get usage stats error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to get usage stats'
        });
    }
};

// Create new temporary email
export const createTempEmail = async (req, res) => {
    try {
        const userId = req.user?.userId || null;
        const sessionId = req.headers['x-session-id'] || req.sessionID || 'anonymous';
        const { customEmail, domain } = req.body;

        // Determine user plan
        let userPlan = 'Anonymous';
        if (userId) {
            const subscription = await subscriptionService.getUserSubscription(userId);
            userPlan = subscription.currentPlan;
        }

        // Check rate limit
        const rateLimitStatus = await rateLimitService.canGenerateEmail(userId, sessionId, userPlan);
        
        if (!rateLimitStatus.allowed) {
            return res.status(429).json({
                success: false,
                message: rateLimitStatus.requiresAuth 
                    ? 'Please create an account to generate more emails'
                    : `Rate limit exceeded. ${rateLimitStatus.nextTier ? `Upgrade to ${rateLimitStatus.nextTier} plan or wait until ${rateLimitStatus.resetTime.toLocaleTimeString()}` : `Please wait until ${rateLimitStatus.resetTime.toLocaleTimeString()}`}`,
                data: rateLimitStatus
            });
        }

        const email = await emailService.createTempEmail(userId, customEmail, domain);
        
        // Record generation
        await rateLimitService.recordEmailGeneration(userId, sessionId, email.emailAddress, userPlan);
        
        res.status(201).json({
            success: true,
            message: 'Temporary email created successfully',
            data: {
                ...email,
                rateLimit: {
                    remaining: rateLimitStatus.remaining,
                    limit: rateLimitStatus.currentLimit
                }
            }
        });
    } catch (error) {
        console.error('Create email error:', error);
        const statusCode = error.message.includes('limit') ? 429 : 500;
        res.status(statusCode).json({
            success: false,
            message: error.message || 'Failed to create temporary email'
        });
    }
};

// Get all user emails
export const getUserEmails = async (req, res) => {
    try {
        const userId = req.user.userId;
        const emails = await emailService.getUserEmails(userId);
        
        res.status(200).json({
            success: true,
            data: emails
        });
    } catch (error) {
        console.error('Get emails error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch emails'
        });
    }
};

// Get single email
export const getEmail = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId } = req.params;

        const email = await emailService.getEmail(userId, emailId);
        
        res.status(200).json({
            success: true,
            data: email
        });
    } catch (error) {
        console.error('Get email error:', error);
        res.status(404).json({
            success: false,
            message: error.message || 'Email not found'
        });
    }
};

// Delete email
export const deleteEmail = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId } = req.params;

        await emailService.deleteEmail(userId, emailId);
        
        res.status(200).json({
            success: true,
            message: 'Email deleted successfully'
        });
    } catch (error) {
        console.error('Delete email error:', error);
        res.status(404).json({
            success: false,
            message: error.message || 'Failed to delete email'
        });
    }
};

// Refresh/Extend email
export const refreshEmail = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId } = req.params;

        const email = await emailService.refreshEmail(userId, emailId);
        
        res.status(200).json({
            success: true,
            message: 'Email expiry extended successfully',
            data: email
        });
    } catch (error) {
        console.error('Refresh email error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to refresh email'
        });
    }
};

// Get email inbox
export const getEmailInbox = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId } = req.params;

        const inbox = await emailService.getEmailInbox(userId, emailId);
        
        res.status(200).json({
            success: true,
            data: inbox
        });
    } catch (error) {
        console.error('Get inbox error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch inbox'
        });
    }
};

// Add message to inbox (for testing/demo)
export const addMessageToInbox = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId } = req.params;
        const messageData = req.body;

        const email = await emailService.addMessageToInbox(userId, emailId, messageData);
        
        res.status(201).json({
            success: true,
            message: 'Message added to inbox',
            data: email
        });
    } catch (error) {
        console.error('Add message error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to add message'
        });
    }
};

// Mark message as read
export const markMessageAsRead = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId, messageId } = req.params;

        const email = await emailService.markMessageAsRead(userId, emailId, messageId);
        
        res.status(200).json({
            success: true,
            message: 'Message marked as read',
            data: email
        });
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to mark message as read'
        });
    }
};

// Delete message
export const deleteMessage = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { emailId, messageId } = req.params;

        const email = await emailService.deleteMessage(userId, emailId, messageId);
        
        res.status(200).json({
            success: true,
            message: 'Message deleted successfully',
            data: email
        });
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to delete message'
        });
    }
};

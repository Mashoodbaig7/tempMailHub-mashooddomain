import EmailGeneration from '../../../models/EmailGenerationModel.js';
import subscriptionService from './subscriptionService.js';

class RateLimitService {
    // Get rate limit configuration based on plan
    getRateLimitConfig(userPlan) {
        const configs = {
            'Anonymous': { hourlyLimit: 2, requiresAuth: true },
            'Free': { hourlyLimit: 4, nextTier: 'Standard' },
            'Standard': { hourlyLimit: 8, nextTier: 'Premium' },
            'Premium': { hourlyLimit: null } // Unlimited
        };
        
        return configs[userPlan] || configs['Anonymous'];
    }

    // Check if user can generate email
    async canGenerateEmail(userId, sessionId, userPlan = 'Anonymous') {
        try {
            const config = this.getRateLimitConfig(userPlan);
            
            // Premium users have unlimited
            if (userPlan === 'Premium') {
                return {
                    allowed: true,
                    remaining: null,
                    resetTime: null,
                    requiresUpgrade: false
                };
            }

            // Calculate time window (1 hour ago)
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

            // Query based on user type
            const query = userId 
                ? { userId, generatedAt: { $gte: oneHourAgo } }
                : { sessionId, generatedAt: { $gte: oneHourAgo } };

            const emailsGeneratedInLastHour = await EmailGeneration.countDocuments(query);

            if (emailsGeneratedInLastHour >= config.hourlyLimit) {
                // Find the oldest email in this hour
                const oldestEmail = await EmailGeneration.findOne(query)
                    .sort({ generatedAt: 1 });

                const resetTime = oldestEmail 
                    ? new Date(oldestEmail.generatedAt.getTime() + 60 * 60 * 1000)
                    : new Date(Date.now() + 60 * 60 * 1000);

                return {
                    allowed: false,
                    remaining: 0,
                    resetTime,
                    requiresUpgrade: true,
                    requiresAuth: config.requiresAuth,
                    currentLimit: config.hourlyLimit,
                    nextTier: config.nextTier
                };
            }

            return {
                allowed: true,
                remaining: config.hourlyLimit - emailsGeneratedInLastHour,
                resetTime: null,
                requiresUpgrade: false,
                currentLimit: config.hourlyLimit
            };
        } catch (error) {
            console.error('Rate limit check error:', error);
            throw error;
        }
    }

    // Record email generation
    async recordEmailGeneration(userId, sessionId, emailAddress, userPlan) {
        try {
            await EmailGeneration.create({
                userId: userId || null,
                sessionId,
                emailAddress,
                generatedAt: new Date(),
                expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
                userPlan
            });
        } catch (error) {
            console.error('Record email generation error:', error);
            throw error;
        }
    }

    // Get user's current usage stats
    async getUserUsageStats(userId, sessionId, userPlan) {
        try {
            const config = this.getRateLimitConfig(userPlan);
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

            const query = userId 
                ? { userId, generatedAt: { $gte: oneHourAgo } }
                : { sessionId, generatedAt: { $gte: oneHourAgo } };

            const emailsGeneratedInLastHour = await EmailGeneration.countDocuments(query);

            // Get total count (all time)
            const totalGenerated = await EmailGeneration.countDocuments(
                userId ? { userId } : { sessionId }
            );

            return {
                hourlyUsed: emailsGeneratedInLastHour,
                hourlyLimit: config.hourlyLimit,
                remaining: config.hourlyLimit ? config.hourlyLimit - emailsGeneratedInLastHour : null,
                totalGenerated,
                userPlan
            };
        } catch (error) {
            console.error('Get usage stats error:', error);
            throw error;
        }
    }

    // Clean up old records (can be run as a cron job)
    async cleanupOldRecords() {
        try {
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const result = await EmailGeneration.deleteMany({
                generatedAt: { $lt: oneDayAgo }
            });
            return result;
        } catch (error) {
            console.error('Cleanup error:', error);
            throw error;
        }
    }
}

export default new RateLimitService();

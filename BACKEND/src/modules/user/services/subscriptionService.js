import UserSubscription from '../../../models/UserSubscriptionModel.js';
import Package from '../../../models/PackagesModel.js';

class SubscriptionService {
    // Get user subscription details
    async getUserSubscription(userId) {
        try {
            let subscription = await UserSubscription.findOne({ userId }).populate('packageId');
            
            // Create default free subscription if not exists
            if (!subscription) {
                subscription = await UserSubscription.create({
                    userId,
                    currentPlan: 'Free',
                    paymentStatus: 'Free',
                    accountStatus: 'Active'
                });
            }
            
            return subscription;
        } catch (error) {
            throw error;
        }
    }

    // Upgrade/Downgrade user subscription
    async updateUserPlan(userId, planName, billingCycle = 'monthly') {
        try {
            const package_ = await Package.findOne({ planName, status: 'Active' });
            
            if (!package_) {
                throw new Error('Invalid package selected');
            }

            let subscription = await UserSubscription.findOne({ userId });
            
            if (!subscription) {
                subscription = new UserSubscription({ userId });
            }

            // Calculate subscription end date based on billing cycle
            const now = new Date();
            let endDate = new Date(now);
            
            if (planName !== 'Free') {
                if (billingCycle === 'yearly') {
                    endDate.setDate(endDate.getDate() + 365);
                } else {
                    endDate.setDate(endDate.getDate() + 30);
                }
            }

            subscription.currentPlan = planName;
            subscription.packageId = package_._id;
            subscription.billingCycle = billingCycle;
            subscription.subscriptionStartDate = now;
            subscription.subscriptionEndDate = planName !== 'Free' ? endDate : null;
            subscription.paymentStatus = planName === 'Free' ? 'Free' : 'Paid';
            subscription.accountStatus = 'Active';
            subscription.autoRenew = planName !== 'Free';
            
            await subscription.save();
            
            return subscription;
        } catch (error) {
            throw error;
        }
    }

    // Cancel subscription
    async cancelSubscription(userId) {
        try {
            const subscription = await UserSubscription.findOne({ userId });
            
            if (!subscription) {
                throw new Error('No subscription found');
            }

            subscription.currentPlan = 'Free';
            subscription.packageId = null;
            subscription.autoRenew = false;
            subscription.paymentStatus = 'Free';
            subscription.subscriptionEndDate = null;
            
            await subscription.save();
            
            return subscription;
        } catch (error) {
            throw error;
        }
    }

    // Pause subscription
    async pauseSubscription(userId) {
        try {
            const subscription = await UserSubscription.findOne({ userId });
            
            if (!subscription) {
                throw new Error('No subscription found');
            }

            if (subscription.currentPlan === 'Free') {
                throw new Error('Cannot pause free plan');
            }

            subscription.accountStatus = subscription.accountStatus === 'Active' ? 'Inactive' : 'Active';
            subscription.autoRenew = subscription.accountStatus === 'Active';
            
            await subscription.save();
            
            return subscription;
        } catch (error) {
            throw error;
        }
    }

    // Check if user can generate email (rate limiting)
    async canGenerateEmail(userId) {
        try {
            const subscription = await UserSubscription.findOne({ userId });
            
            if (!subscription) {
                return { canGenerate: false, reason: 'No subscription found' };
            }

            if (subscription.accountStatus !== 'Active') {
                return { canGenerate: false, reason: 'Account is not active' };
            }

            const now = new Date();
            const lastReset = new Date(subscription.lastEmailResetDate);
            const hoursSinceReset = (now - lastReset) / (1000 * 60 * 60);

            // Reset counter if more than 1 hour has passed (for Free plan)
            if (subscription.currentPlan === 'Free' && hoursSinceReset >= 1) {
                subscription.emailsGeneratedToday = 0;
                subscription.lastEmailResetDate = now;
                await subscription.save();
            }

            const { emailLimit } = subscription.planFeatures;

            // Unlimited for Premium
            if (emailLimit === -1) {
                return { canGenerate: true, subscription };
            }

            // Check limit for Free and Standard
            if (subscription.emailsGeneratedToday >= emailLimit) {
                return { 
                    canGenerate: false, 
                    reason: `Email limit reached (${emailLimit} per hour)`,
                    resetTime: new Date(lastReset.getTime() + 60 * 60 * 1000)
                };
            }

            return { canGenerate: true, subscription };
        } catch (error) {
            throw error;
        }
    }

    // Increment email count
    async incrementEmailCount(userId) {
        try {
            const subscription = await UserSubscription.findOne({ userId });
            
            if (subscription) {
                subscription.emailsGeneratedToday += 1;
                subscription.totalEmailsGenerated += 1;
                await subscription.save();
            }
            
            return subscription;
        } catch (error) {
            throw error;
        }
    }

    // Get all available packages
    async getAllPackages() {
        try {
            const packages = await Package.find({ status: 'Active' });
            return packages;
        } catch (error) {
            throw error;
        }
    }
}

export default new SubscriptionService();

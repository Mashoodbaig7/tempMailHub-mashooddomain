import TempEmail from '../../../models/TempEmailModel.js';
import subscriptionService from './subscriptionService.js';
import crypto from 'crypto';

class EmailService {
    // Generate random email address
    generateRandomEmail(domain = 'tempmail.com') {
        const randomString = crypto.randomBytes(8).toString('hex');
        return `${randomString}@${domain}`;
    }

    // Create new temporary email
    async createTempEmail(userId, customEmail = null, domain = null) {
        try {
            // Check if user can generate email
            const { canGenerate, reason, subscription, resetTime } = await subscriptionService.canGenerateEmail(userId);
            
            if (!canGenerate) {
                throw new Error(reason || 'Cannot generate email at this time');
            }

            // Generate email address
            let emailAddress;
            if (customEmail && domain) {
                emailAddress = `${customEmail}@${domain}`;
            } else if (customEmail) {
                emailAddress = `${customEmail}@tempmail.com`;
            } else {
                emailAddress = this.generateRandomEmail(domain || 'tempmail.com');
            }

            // Check if email already exists
            const existingEmail = await TempEmail.findOne({ emailAddress });
            if (existingEmail) {
                if (customEmail) {
                    throw new Error('This email address is already taken');
                }
                // If random, try again
                emailAddress = this.generateRandomEmail(domain || 'tempmail.com');
            }

            // Calculate expiry time based on plan
            const expiryMinutes = subscription.planFeatures.emailExpiry;
            const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

            // Create email
            const tempEmail = await TempEmail.create({
                userId,
                emailAddress,
                domain: domain || 'tempmail.com',
                expiresAt,
                inbox: []
            });

            // Increment email count
            await subscriptionService.incrementEmailCount(userId);

            return tempEmail;
        } catch (error) {
            throw error;
        }
    }

    // Get all user emails
    async getUserEmails(userId) {
        try {
            const emails = await TempEmail.find({ userId, isActive: true }).sort({ createdAt: -1 });
            return emails;
        } catch (error) {
            throw error;
        }
    }

    // Get single email
    async getEmail(userId, emailId) {
        try {
            const email = await TempEmail.findOne({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }
            
            return email;
        } catch (error) {
            throw error;
        }
    }

    // Delete email
    async deleteEmail(userId, emailId) {
        try {
            const email = await TempEmail.findOneAndDelete({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }
            
            return email;
        } catch (error) {
            throw error;
        }
    }

    // Refresh/Extend email expiry
    async refreshEmail(userId, emailId) {
        try {
            const email = await TempEmail.findOne({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }

            const subscription = await subscriptionService.getUserSubscription(userId);
            const expiryMinutes = subscription.planFeatures.emailExpiry;
            
            // Extend expiry time
            email.expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);
            await email.save();
            
            return email;
        } catch (error) {
            throw error;
        }
    }

    // Get email inbox/messages
    async getEmailInbox(userId, emailId) {
        try {
            const email = await TempEmail.findOne({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }
            
            return email.inbox;
        } catch (error) {
            throw error;
        }
    }

    // Add message to inbox (simulated for demo)
    async addMessageToInbox(userId, emailId, messageData) {
        try {
            const email = await TempEmail.findOne({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }

            const subscription = await subscriptionService.getUserSubscription(userId);
            const maxStorage = subscription.planFeatures.inboxStorage;

            // Check storage limit
            if (maxStorage > 0 && email.inbox.length >= maxStorage) {
                // Remove oldest message if limit reached
                email.inbox.shift();
            }

            // Add new message
            email.inbox.push({
                from: messageData.from,
                subject: messageData.subject || 'No Subject',
                body: messageData.body || '',
                htmlBody: messageData.htmlBody,
                attachments: messageData.attachments || [],
                receivedAt: new Date(),
                isRead: false
            });

            await email.save();
            
            return email;
        } catch (error) {
            throw error;
        }
    }

    // Mark message as read
    async markMessageAsRead(userId, emailId, messageId) {
        try {
            const email = await TempEmail.findOne({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }

            const message = email.inbox.id(messageId);
            if (message) {
                message.isRead = true;
                await email.save();
            }
            
            return email;
        } catch (error) {
            throw error;
        }
    }

    // Delete message from inbox
    async deleteMessage(userId, emailId, messageId) {
        try {
            const email = await TempEmail.findOne({ _id: emailId, userId });
            
            if (!email) {
                throw new Error('Email not found');
            }

            email.inbox.pull(messageId);
            await email.save();
            
            return email;
        } catch (error) {
            throw error;
        }
    }

    // Clean up expired emails (cron job)
    async cleanupExpiredEmails() {
        try {
            const now = new Date();
            const result = await TempEmail.deleteMany({ 
                expiresAt: { $lt: now },
                isActive: true 
            });
            
            return result;
        } catch (error) {
            throw error;
        }
    }
}

export default new EmailService();

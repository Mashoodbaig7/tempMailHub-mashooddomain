import UserDomain from '../../../models/UserDomainModel.js';
import subscriptionService from './subscriptionService.js';
import crypto from 'crypto';
import dns from 'dns';
import { promisify } from 'util';

const resolveMx = promisify(dns.resolveMx);
const resolveTxt = promisify(dns.resolveTxt);

class DomainService {
    // Add new domain for user
    async addDomain(userId, domainName) {
        try {
            // Check if user has Standard or Premium plan
            const subscription = await subscriptionService.getUserSubscription(userId);
            
            if (subscription.currentPlan === 'Free') {
                throw new Error('Custom domains are only available for Standard and Premium plan users. Please upgrade your plan.');
            }

            // Check if domain already exists for this user
            const existingDomain = await UserDomain.findOne({ userId, domainName });
            if (existingDomain) {
                throw new Error('This domain is already added to your account');
            }

            // Generate verification token
            const verificationToken = crypto.randomBytes(32).toString('hex');

            const domain = await UserDomain.create({
                userId,
                domainName,
                verificationToken,
                status: 'Pending',
                mxVerificationStatus: 'pending',
                txtVerificationStatus: 'pending'
            });

            return domain;
        } catch (error) {
            throw error;
        }
    }

    // Verify both MX and TXT Records
    async verifyDomain(userId, domainId) {
        try {
            const domain = await UserDomain.findOne({ _id: domainId, userId });
            
            if (!domain) {
                throw new Error('Domain not found');
            }

            domain.verificationAttempts += 1;
            domain.lastVerificationAttempt = Date.now();

            let mxVerified = false;
            let txtVerified = false;
            let errorMessages = [];

            // Try MX Record Verification
            try {
                const mxRecords = await resolveMx(domain.domainName);
                
                if (mxRecords && mxRecords.length > 0) {
                    // Store MX records
                    domain.mxRecords = mxRecords.map(record => ({
                        exchange: record.exchange,
                        priority: record.priority
                    }));

                    // Check for mx3.zoho.com with priority 10
                    const hasRequiredMx = mxRecords.some(record => 
                        record.exchange.toLowerCase() === 'mx3.zoho.com' && record.priority === 10
                    );

                    if (hasRequiredMx) {
                        mxVerified = true;
                        domain.mxVerificationStatus = 'verified';
                    } else {
                        domain.mxVerificationStatus = 'failed';
                        errorMessages.push('MX record not found or incorrect. Expected: mx3.zoho.com with priority 10');
                    }
                } else {
                    domain.mxVerificationStatus = 'failed';
                    errorMessages.push('No MX records found');
                }
            } catch (dnsError) {
                domain.mxVerificationStatus = 'failed';
                errorMessages.push(`MX lookup failed: ${dnsError.message}`);
            }

            // Try TXT Record Verification (Backup)
            try {
                const txtRecords = await resolveTxt(domain.domainName);
                
                if (txtRecords && txtRecords.length > 0) {
                    // Flatten TXT records (they come as arrays of arrays)
                    const flatRecords = txtRecords.flat();
                    
                    // Check for verification token
                    const expectedTxt = `tempmail-verification=${domain.verificationToken}`;
                    const hasRequiredTxt = flatRecords.some(record => 
                        record.includes(`tempmail-verification=${domain.verificationToken}`)
                    );

                    if (hasRequiredTxt) {
                        txtVerified = true;
                        domain.txtVerificationStatus = 'verified';
                    } else {
                        domain.txtVerificationStatus = 'pending';
                    }
                } else {
                    domain.txtVerificationStatus = 'pending';
                }
            } catch (dnsError) {
                domain.txtVerificationStatus = 'failed';
                errorMessages.push(`TXT lookup failed: ${dnsError.message}`);
            }

            // Domain is verified if either MX or TXT is verified
            if (mxVerified || txtVerified) {
                domain.isVerified = true;
                domain.status = 'Active';
                domain.verifiedAt = new Date();
            } else {
                domain.isVerified = false;
                domain.status = 'Pending';
            }

            domain.updatedAt = Date.now();
            await domain.save();
            
            if (!domain.isVerified && errorMessages.length > 0) {
                throw new Error(errorMessages.join('. '));
            }

            return domain;
        } catch (error) {
            throw error;
        }
    }

    // Get all user domains
    async getUserDomains(userId) {
        try {
            const domains = await UserDomain.find({ userId }).sort({ createdAt: -1 });
            return domains;
        } catch (error) {
            throw error;
        }
    }

    // Update domain
    async updateDomain(userId, domainId, updateData) {
        try {
            const domain = await UserDomain.findOne({ _id: domainId, userId });
            
            if (!domain) {
                throw new Error('Domain not found');
            }

            // Only allow updating certain fields
            if (updateData.domainName) {
                domain.domainName = updateData.domainName;
                domain.isVerified = false; // Reset verification if domain name changes
                domain.verificationToken = crypto.randomBytes(32).toString('hex');
                domain.status = 'Pending';
            }

            domain.updatedAt = Date.now();
            await domain.save();
            
            return domain;
        } catch (error) {
            throw error;
        }
    }

    // Delete domain
    async deleteDomain(userId, domainId) {
        try {
            const domain = await UserDomain.findOneAndDelete({ _id: domainId, userId });
            
            if (!domain) {
                throw new Error('Domain not found');
            }
            
            return domain;
        } catch (error) {
            throw error;
        }
    }

    // Toggle domain status
    async toggleDomainStatus(userId, domainId) {
        try {
            const domain = await UserDomain.findOne({ _id: domainId, userId });
            
            if (!domain) {
                throw new Error('Domain not found');
            }

            domain.status = domain.status === 'Active' ? 'Inactive' : 'Active';
            domain.updatedAt = Date.now();
            
            await domain.save();
            
            return domain;
        } catch (error) {
            throw error;
        }
    }
}

export default new DomainService();

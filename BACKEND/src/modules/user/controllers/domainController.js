import domainService from '../services/domainService.js';

// Add new domain
export const addDomain = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { domainName } = req.body;

        if (!domainName) {
            return res.status(400).json({
                success: false,
                message: 'Domain name is required'
            });
        }

        // Basic domain validation
        const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/;
        if (!domainRegex.test(domainName)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid domain name format'
            });
        }

        const domain = await domainService.addDomain(userId, domainName.toLowerCase());
        
        res.status(201).json({
            success: true,
            message: 'Domain added successfully. Please verify your domain.',
            data: domain
        });
    } catch (error) {
        console.error('Add domain error:', error);
        res.status(error.message.includes('Premium') ? 403 : 500).json({
            success: false,
            message: error.message || 'Failed to add domain'
        });
    }
};

// Get all user domains
export const getUserDomains = async (req, res) => {
    try {
        const userId = req.user.userId;
        const domains = await domainService.getUserDomains(userId);
        
        res.status(200).json({
            success: true,
            data: domains
        });
    } catch (error) {
        console.error('Get domains error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch domains'
        });
    }
};

// Get single domain
export const getDomain = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { domainId } = req.params;

        const domain = await domainService.getDomain(userId, domainId);
        
        res.status(200).json({
            success: true,
            data: domain
        });
    } catch (error) {
        console.error('Get domain error:', error);
        res.status(404).json({
            success: false,
            message: error.message || 'Domain not found'
        });
    }
};

// Update domain
export const updateDomain = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { domainId } = req.params;
        const updateData = req.body;

        const domain = await domainService.updateDomain(userId, domainId, updateData);
        
        res.status(200).json({
            success: true,
            message: 'Domain updated successfully',
            data: domain
        });
    } catch (error) {
        console.error('Update domain error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update domain'
        });
    }
};

// Delete domain
export const deleteDomain = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { domainId } = req.params;

        await domainService.deleteDomain(userId, domainId);
        
        res.status(200).json({
            success: true,
            message: 'Domain deleted successfully'
        });
    } catch (error) {
        console.error('Delete domain error:', error);
        res.status(404).json({
            success: false,
            message: error.message || 'Failed to delete domain'
        });
    }
};

// Verify domain
export const verifyDomain = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { domainId } = req.params;

        const domain = await domainService.verifyDomain(userId, domainId);
        
        res.status(200).json({
            success: true,
            message: 'Domain verified successfully',
            data: domain
        });
    } catch (error) {
        console.error('Verify domain error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to verify domain'
        });
    }
};

// Toggle domain status
export const toggleDomainStatus = async (req, res) => {
    try {
        const userId = req.user.userId;
        const { domainId } = req.params;

        const domain = await domainService.toggleDomainStatus(userId, domainId);
        
        res.status(200).json({
            success: true,
            message: `Domain ${domain.status === 'Active' ? 'activated' : 'deactivated'} successfully`,
            data: domain
        });
    } catch (error) {
        console.error('Toggle domain status error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to toggle domain status'
        });
    }
};

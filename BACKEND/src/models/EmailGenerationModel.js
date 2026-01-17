import mongoose from 'mongoose';

const emailGenerationSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        default: null // null for anonymous users
    },
    sessionId: {
        type: String, // For tracking anonymous users
        required: true
    },
    emailAddress: {
        type: String,
        required: true
    },
    generatedAt: {
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date,
        required: true
    },
    userPlan: {
        type: String,
        enum: ['Anonymous', 'Free', 'Standard', 'Premium'],
        default: 'Anonymous'
    }
});

// Index for efficient queries
emailGenerationSchema.index({ userId: 1, generatedAt: -1 });
emailGenerationSchema.index({ sessionId: 1, generatedAt: -1 });
emailGenerationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Auto-delete expired emails

const EmailGeneration = mongoose.model('EmailGeneration', emailGenerationSchema);
export default EmailGeneration;

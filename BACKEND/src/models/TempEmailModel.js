import mongoose from 'mongoose';

const tempEmailSchema = new mongoose.Schema({
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    emailAddress: { 
        type: String, 
        required: true,
        trim: true,
        lowercase: true,
        unique: true
    },
    inbox: [{
        from: { type: String, required: true },
        subject: { type: String, default: 'No Subject' },
        body: { type: String, default: '' },
        htmlBody: { type: String },
        attachments: [{
            filename: String,
            contentType: String,
            size: Number,
            url: String
        }],
        receivedAt: { type: Date, default: Date.now },
        isRead: { type: Boolean, default: false }
    }],
    domain: { 
        type: String, 
        default: 'tempmail.com' 
    },
    expiresAt: { 
        type: Date, 
        required: true 
    },
    isActive: { 
        type: Boolean, 
        default: true 
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    }
});

// Index for faster queries
tempEmailSchema.index({ userId: 1, isActive: 1 });
tempEmailSchema.index({ expiresAt: 1 });
tempEmailSchema.index({ emailAddress: 1 });

const TempEmail = mongoose.model('TempEmail', tempEmailSchema);
export default TempEmail;

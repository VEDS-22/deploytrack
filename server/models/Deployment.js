import mongoose from 'mongoose';

export const ENVIRONMENTS = ['development', 'staging', 'production'];
export const STATUSES = ['in_progress', 'success', 'failed', 'rolled_back'];

const deploymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceName: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [80, 'Service name cannot exceed 80 characters'],
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      maxlength: [30, 'Version cannot exceed 30 characters'],
    },
    environment: {
      type: String,
      enum: { values: ENVIRONMENTS, message: 'Invalid environment' },
      required: [true, 'Environment is required'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Invalid status' },
      default: 'in_progress',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    deployedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Deployment', deploymentSchema);
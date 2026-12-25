import mongoose from 'mongoose';
import { REQUEST_STATUS, PAYMENT_STATUS, PROCESSING_STATUS } from '../utils/constants.js';

const { ObjectId } = mongoose.Schema.Types;

const personSnapshot = { name: String, email: String, phone: String };

const itemSchema = new mongoose.Schema({
  category: { type: ObjectId, ref: 'Category', required: true },
  // Snapshot of category data at request time: later edits/deactivation never change this request
  categoryName: { type: String, required: true },
  categoryImage: String,
  unitPrice: { type: Number, required: true, min: 0 },
  estimatedWeight: { type: Number, required: true, min: 0.1 },
  description: String,
  image: String,
  actualWeight: { type: Number, min: 0, default: null },
  // Recycling
  recyclableWeight: { type: Number, min: 0, default: null },
  nonRecyclableWeight: { type: Number, min: 0, default: null },
  recyclingCenter: { type: ObjectId, ref: 'RecyclingCenter', default: null },
  recyclingCenterName: String,
  processingNotes: String,
  processingStatus: { type: String, enum: Object.values(PROCESSING_STATUS), default: PROCESSING_STATUS.PENDING },
  processedAt: Date,
});

const historySchema = new mongoose.Schema(
  { status: String, note: String, by: { type: ObjectId, ref: 'User' }, byRole: String, at: { type: Date, default: Date.now } },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    customer: { type: ObjectId, ref: 'User', required: true, index: true },
    customerInfo: personSnapshot,
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    pickup: {
      address: { type: String, required: true },
      area: { type: ObjectId, ref: 'Area', required: true },
      areaName: String,
      city: String,
      preferredDate: { type: Date, required: true },
      preferredTimeSlot: { type: String, required: true },
      instructions: String,
    },
    estimatedFee: { type: Number, required: true },
    finalFee: { type: Number, default: null },
    operator: { type: ObjectId, ref: 'User', default: null, index: true },
    operatorInfo: personSnapshot,
    schedule: { date: Date, timeSlot: String, confirmedAt: Date },
    collectionDetails: { collectedAt: Date, proofImage: String, notes: String },
    status: { type: String, enum: Object.values(REQUEST_STATUS), default: REQUEST_STATUS.REQUESTED, index: true },
    paymentStatus: { type: String, enum: Object.values(PAYMENT_STATUS), default: PAYMENT_STATUS.UNPAID, index: true },
    rejectionReason: String,
    cancellationReason: String,
    approvedAt: Date,
    paidAt: Date,
    completedAt: Date,
    statusHistory: [historySchema],
  },
  { timestamps: true }
);

requestSchema.index({ 'customerInfo.name': 1 });
requestSchema.index({ createdAt: -1 });

requestSchema.methods.pushStatus = function (status, user, note) {
  this.status = status;
  this.statusHistory.push({ status, note, by: user?.id, byRole: user?.role });
};

export const CollectionRequest =
  mongoose.models.CollectionRequest || mongoose.model('CollectionRequest', requestSchema);

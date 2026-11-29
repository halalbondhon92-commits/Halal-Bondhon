import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPremiumRequest extends Document {
  userId: mongoose.Types.ObjectId | string;
  userEmail: string;
  userName: string;
  planId: "basic" | "standard" | "guardian";
  planName: string;
  price: number;
  credits: number;
  durationDays: number;
  paymentMethod: "bkash" | "nagad" | "bank";
  senderPhone: string;
  trxId: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
  updatedAt: Date;
}

const PremiumRequestSchema = new Schema<IPremiumRequest>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    userEmail: { type: String, required: true },
    userName: { type: String, required: true },
    planId: {
      type: String,
      enum: ["basic", "standard", "guardian"],
      required: true,
    },
    planName: { type: String, required: true },
    price: { type: Number, required: true },
    credits: { type: Number, required: true },
    durationDays: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["bkash", "nagad", "bank"],
      required: true,
    },
    senderPhone: { type: String, required: true, trim: true },
    trxId: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

const PremiumRequest: Model<IPremiumRequest> =
  (mongoose.models.PremiumRequest as Model<IPremiumRequest> | undefined) ||
  mongoose.model<IPremiumRequest>("PremiumRequest", PremiumRequestSchema);

export default PremiumRequest;
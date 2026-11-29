import mongoose, { Schema, Document, Model } from "mongoose";

export type PremiumPlanType = "none" | "basic" | "standard" | "guardian";

export interface IUser extends Document {
  fullName: string;
  email: string;
  phone?: string;
  gender: "groom" | "bride";
  password?: string;
  googleId?: string;
  avatar?: string;
  role: "user" | "admin";
  isVerified: boolean;
  isPremium: boolean;
  premiumPlan: PremiumPlanType;
  contactCredits: number;
  premiumExpiresAt?: Date | null;
  unlockedBiodatas: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: false, default: "", trim: true },
    gender: {
      type: String,
      enum: ["groom", "bride"],
      required: true,
      default: "groom",
    },
    password: { type: String, required: false, default: "" },
    googleId: { type: String, required: false, default: "" },
    avatar: { type: String, required: false, default: "" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isVerified: { type: Boolean, default: false },
    isPremium: { type: Boolean, default: false },
    premiumPlan: {
      type: String,
      enum: ["none", "basic", "standard", "guardian"],
      default: "none",
    },
    contactCredits: { type: Number, default: 0, min: 0 },
    premiumExpiresAt: { type: Date, default: null },
    unlockedBiodatas: [
      { type: Schema.Types.ObjectId, ref: "Biodata", default: [] },
    ],
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
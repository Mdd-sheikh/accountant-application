import mongoose, { Schema } from "mongoose";

const User_Register_Schema = new Schema({

  name: {
    type: String,
    required: true,
    trim: true
  },


  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },

  password: {
    type: String,
    required: true
  },

  // ---- team access ----
  // Account owners have no ownerId. A team member points at the owner whose
  // data they work on; their role limits what they may change.
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User_Registration",
    index: true
  },
  role: {
    type: String,
    enum: ["admin", "staff", "viewer"],   // owners keep this empty
  },
  active: { type: Boolean, default: true },

  // password reset (token is stored only as a hash)
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },

}, { timestamps: true });

export const UserRegister = mongoose.model("User_Registration", User_Register_Schema);

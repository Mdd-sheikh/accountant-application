import mongoose, { Schema } from "mongoose";

const ItemSchema = new Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User_Registration",
    required: true
  },

  isDemo: { type: Boolean, default: false },

  // BASIC
  name: {
    type: String,
    trim: true
  },

  unit: {
    type: String, // PCS, KG, BAG
    
  },

  // TAX
  hsnCode: {
    type: String
  },

  gstRate: {
    type: Number,
    
  },

  cessRate: {
    type: Number,
    default: 0
  },


  // PRICING
  price: {
    type: Number,
    default: 0
  },

  // INVENTORY
  quantity: {
    type: Number,
  },

  discount: {
    type: Number,
  },

  category: {
    type: String
  },

  // the code on the pack, so a barcode scanner at the counter can add the item
  barcode: {
    type: String,
    trim: true,
    maxlength: 64
  },


}, { timestamps: true });

export const Item = mongoose.model("item", ItemSchema);
const mongoose = require("mongoose");

const userOrderViewSchema = new mongoose.Schema(
  {
    orderId: { type: Number, required: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    hidden: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userOrderViewSchema.index({ orderId: 1, userEmail: 1 }, { unique: true });

module.exports = mongoose.model("UserOrderView", userOrderViewSchema);

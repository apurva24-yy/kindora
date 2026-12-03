
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: ["Books", "Clothing", "Food", "Essentials"],
    },

    condition: {
      type: String,
      default: "Good",
    },

    location: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      default: "Donate",
    },

    // User who created the listing
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Current availability
    status: {
      type: String,
      enum: ["Available", "Requested", "Claimed"],
      default: "Available",
    },

    // User requesting the item
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // Message from the requesting user
    requestMessage: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    // Time when the request was submitted
    requestedAt: {
      type: Date,
      default: null,
    },

    // Time when the donor approved the request
    claimedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Item", itemSchema);

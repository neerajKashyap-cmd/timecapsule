const mongoose = require("mongoose");

const entrySchema = new mongoose.Schema(
  {
    subtitle: { type: String, trim: true, maxlength: 120, default: "" },
    text: { type: String, required: true, maxlength: 10000 },
  },
  { _id: false }
);

const capsuleSchema = new mongoose.Schema(
  {
    capsuleId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      maxlength: 10000,
    },
    // Optional additional messages bundled into the same capsule (collections)
    entries: {
      type: [entrySchema],
      default: [],
    },
    theme: {
      type: String,
      enum: ["letter", "birthday", "milestone", "team"],
      default: "letter",
    },
    passwordHash: {
      type: String,
      required: true,
    },
    unlockDate: {
      type: Date,
      required: true,
    },
    senderName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "",
    },
    // Single optional attachment: image, audio, or video
    attachment: {
      path: { type: String, default: null },       // public URL path e.g. /uploads/capsules/xyz.png
      mimeType: { type: String, default: null },
      kind: { type: String, enum: ["image", "audio", "video", null], default: null },
      originalName: { type: String, default: null },
    },
    isOpened: {
      type: Boolean,
      default: false,
    },
    openedAt: {
      type: Date,
      default: null,
    },
    failedAttempts: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Capsule", capsuleSchema);

const express = require("express");
const rateLimit = require("express-rate-limit");
const router = express.Router();

const { createCapsule, getStatus, openCapsule, deleteCapsule } = require("../controllers/capsuleController");
const { getStats } = require("../controllers/adminController");
const { upload } = require("../utils/upload");

// Limit brute-force attempts against the unlock endpoint, per IP.
// Works alongside the existing per-capsule failedAttempts counter.
const openLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 unlock attempts per IP per window across all capsules
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Too many unlock attempts from this device. Please try again later." },
});

// Light limiter for capsule creation to deter spam/abuse.
const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: "Too many capsules created from this device. Please try again later." },
});

function handleUpload(req, res, next) {
  upload.single("attachment")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message || "File upload failed." });
    }
    next();
  });
}

router.post("/capsules", createLimiter, handleUpload, createCapsule);
router.get("/capsules/:id/status", getStatus);
router.post("/capsules/:id/open", openLimiter, openCapsule);
router.delete("/capsules/:id", openLimiter, deleteCapsule);

router.post("/admin/stats", getStats);

module.exports = router;

const bcrypt = require("bcrypt");
const fs = require("fs");
const path = require("path");
const Capsule = require("../models/Capsule");
const generateCapsuleId = require("../utils/generateId");
const { kindForMime } = require("../utils/upload");

const SALT_ROUNDS = 12;
const MAX_ATTEMPTS = 5;
const VALID_THEMES = ["letter", "birthday", "milestone", "team"];

function removeUploadedFile(file) {
  if (!file) return;
  fs.unlink(file.path, (err) => {
    if (err) console.error("Failed to remove orphaned upload:", err.message);
  });
}

/**
 * POST /api/capsules
 * Create a new time capsule. Supports multipart/form-data with an optional
 * "attachment" file and a JSON-stringified "entries" field for bundled messages.
 */
async function createCapsule(req, res) {
  try {
    const { title, message, unlockDate, password, senderName, theme } = req.body;
    let { entries } = req.body;

    if (!title || !message || !unlockDate || !password) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        error: "Title, message, unlock date, and password are all required.",
      });
    }

    if (password.length < 4) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        error: "Password must be at least 4 characters long.",
      });
    }

    const unlock = new Date(unlockDate);
    if (isNaN(unlock.getTime())) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, error: "Invalid unlock date." });
    }
    if (unlock.getTime() <= Date.now()) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        error: "Unlock date must be in the future.",
      });
    }

    // Parse bundled entries (optional multi-message collection)
    let parsedEntries = [];
    if (entries) {
      try {
        parsedEntries = typeof entries === "string" ? JSON.parse(entries) : entries;
        if (!Array.isArray(parsedEntries)) parsedEntries = [];
        parsedEntries = parsedEntries
          .filter((e) => e && typeof e.text === "string" && e.text.trim().length > 0)
          .slice(0, 10) // cap at 10 extra entries
          .map((e) => ({
            subtitle: (e.subtitle || "").toString().trim().slice(0, 120),
            text: e.text.toString().slice(0, 10000),
          }));
      } catch (e) {
        parsedEntries = [];
      }
    }

    const safeTheme = VALID_THEMES.includes(theme) ? theme : "letter";
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Ensure capsule ID uniqueness (astronomically unlikely to collide, but be safe)
    let capsuleId;
    let exists = true;
    while (exists) {
      capsuleId = generateCapsuleId();
      exists = await Capsule.exists({ capsuleId });
    }

    let attachment = { path: null, mimeType: null, kind: null, originalName: null };
    if (req.file) {
      attachment = {
        path: `/uploads/capsules/${req.file.filename}`,
        mimeType: req.file.mimetype,
        kind: kindForMime(req.file.mimetype),
        originalName: req.file.originalname,
      };
    }

    const capsule = await Capsule.create({
      capsuleId,
      title: title.trim(),
      message,
      entries: parsedEntries,
      theme: safeTheme,
      passwordHash,
      unlockDate: unlock,
      senderName: senderName ? senderName.trim() : "",
      attachment,
    });

    return res.status(201).json({
      success: true,
      capsuleId: capsule.capsuleId,
      unlockDate: capsule.unlockDate,
    });
  } catch (err) {
    removeUploadedFile(req.file);
    console.error("createCapsule error:", err);
    const message = err.message && err.message.includes("Unsupported file type")
      ? err.message
      : "Something went wrong while creating the capsule.";
    return res.status(err.message && err.message.includes("Unsupported file type") ? 400 : 500).json({
      success: false,
      error: message,
    });
  }
}

/**
 * GET /api/capsules/:id/status
 * Check whether a capsule exists and whether it's locked, without revealing content.
 * Used by the homepage checker, the open page, and the public embed widget.
 */
async function getStatus(req, res) {
  try {
    const { id } = req.params;
    const capsule = await Capsule.findOne({ capsuleId: id.toUpperCase() });

    if (!capsule) {
      return res.status(404).json({ success: false, error: "No capsule found with that ID." });
    }

    const isLocked = capsule.unlockDate.getTime() > Date.now();

    return res.json({
      success: true,
      title: capsule.title,
      theme: capsule.theme,
      senderName: capsule.senderName,
      unlockDate: capsule.unlockDate,
      isLocked,
      isOpened: capsule.isOpened,
    });
  } catch (err) {
    console.error("getStatus error:", err);
    return res.status(500).json({ success: false, error: "Something went wrong." });
  }
}

/**
 * POST /api/capsules/:id/open
 * Attempt to unlock and reveal a capsule's message (+ entries + attachment).
 */
async function openCapsule(req, res) {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, error: "Password is required." });
    }

    const capsule = await Capsule.findOne({ capsuleId: id.toUpperCase() });

    if (!capsule) {
      return res.status(404).json({ success: false, error: "No capsule found with that ID." });
    }

    const isLocked = capsule.unlockDate.getTime() > Date.now();
    if (isLocked) {
      return res.status(423).json({
        success: false,
        error: "This capsule is still locked.",
        isLocked: true,
        unlockDate: capsule.unlockDate,
      });
    }

    if (capsule.failedAttempts >= MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        error: "Too many failed attempts. This capsule has been locked for security.",
      });
    }

    const match = await bcrypt.compare(password, capsule.passwordHash);

    if (!match) {
      capsule.failedAttempts += 1;
      await capsule.save();
      return res.status(401).json({
        success: false,
        error: "Incorrect password.",
        attemptsRemaining: Math.max(MAX_ATTEMPTS - capsule.failedAttempts, 0),
      });
    }

    if (!capsule.isOpened) {
      capsule.isOpened = true;
      capsule.openedAt = new Date();
      await capsule.save();
    }

    return res.json({
      success: true,
      title: capsule.title,
      message: capsule.message,
      entries: capsule.entries,
      theme: capsule.theme,
      senderName: capsule.senderName,
      unlockDate: capsule.unlockDate,
      createdAt: capsule.createdAt,
      attachment: capsule.attachment && capsule.attachment.path ? capsule.attachment : null,
    });
  } catch (err) {
    console.error("openCapsule error:", err);
    return res.status(500).json({ success: false, error: "Something went wrong while opening the capsule." });
  }
}

/**
 * DELETE /api/capsules/:id
 * Permanently delete a capsule. Requires the correct password regardless of
 * lock state (owners can cancel a capsule before or after its unlock date).
 */
async function deleteCapsule(req, res) {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, error: "Password is required." });
    }

    const capsule = await Capsule.findOne({ capsuleId: id.toUpperCase() });

    if (!capsule) {
      return res.status(404).json({ success: false, error: "No capsule found with that ID." });
    }

    if (capsule.failedAttempts >= MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        error: "Too many failed attempts. This capsule has been locked for security.",
      });
    }

    const match = await bcrypt.compare(password, capsule.passwordHash);
    if (!match) {
      capsule.failedAttempts += 1;
      await capsule.save();
      return res.status(401).json({ success: false, error: "Incorrect password." });
    }

    if (capsule.attachment && capsule.attachment.path) {
      const filePath = path.join(__dirname, "..", "public", capsule.attachment.path);
      fs.unlink(filePath, () => {}); // best-effort cleanup, ignore errors
    }

    await Capsule.deleteOne({ _id: capsule._id });

    return res.json({ success: true });
  } catch (err) {
    console.error("deleteCapsule error:", err);
    return res.status(500).json({ success: false, error: "Something went wrong while deleting the capsule." });
  }
}

module.exports = { createCapsule, getStatus, openCapsule, deleteCapsule };

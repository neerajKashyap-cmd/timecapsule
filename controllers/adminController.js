const Capsule = require("../models/Capsule");

/**
 * POST /api/admin/stats
 * Returns aggregate, non-sensitive stats. Never exposes message content or
 * password hashes. Protected by a single shared ADMIN_PASSWORD env var —
 * intentionally simple since this is a stats-only view, not a data export.
 */
async function getStats(req, res) {
  try {
    const { adminPassword } = req.body;
    const expected = process.env.ADMIN_PASSWORD;

    if (!expected) {
      return res.status(503).json({
        success: false,
        error: "Admin dashboard is not configured. Set ADMIN_PASSWORD in your .env file.",
      });
    }

    if (!adminPassword || adminPassword !== expected) {
      return res.status(401).json({ success: false, error: "Incorrect admin password." });
    }

    const now = new Date();

    const [total, locked, unlocked, opened] = await Promise.all([
      Capsule.countDocuments({}),
      Capsule.countDocuments({ unlockDate: { $gt: now } }),
      Capsule.countDocuments({ unlockDate: { $lte: now } }),
      Capsule.countDocuments({ isOpened: true }),
    ]);

    const upcoming = await Capsule.find({ unlockDate: { $gt: now } })
      .sort({ unlockDate: 1 })
      .limit(8)
      .select("capsuleId title theme unlockDate -_id");

    const withAttachments = await Capsule.countDocuments({ "attachment.path": { $ne: null } });

    return res.json({
      success: true,
      stats: {
        total,
        locked,
        unlocked,
        opened,
        withAttachments,
        upcoming,
      },
    });
  } catch (err) {
    console.error("getStats error:", err);
    return res.status(500).json({ success: false, error: "Something went wrong loading stats." });
  }
}

module.exports = { getStats };

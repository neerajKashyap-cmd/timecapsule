const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res.render("index", { page: "home" });
});

router.get("/create", (req, res) => {
  res.render("create", { page: "create" });
});

router.get("/open", (req, res) => {
  res.render("open", { page: "open", prefillId: "" });
});

// Public shareable open link — prefills the Capsule ID field so a creator
// can share just the URL and the recipient only has to type the password.
router.get("/open/:id", (req, res) => {
  res.render("open", { page: "open", prefillId: req.params.id.toUpperCase() });
});

// Public, password-free embeddable countdown widget for a single capsule.
// Designed to be dropped in an <iframe>.
router.get("/embed/:id", (req, res) => {
  res.render("embed", { capsuleId: req.params.id.toUpperCase() });
});

router.get("/admin", (req, res) => {
  res.render("admin", { page: "admin" });
});

module.exports = router;

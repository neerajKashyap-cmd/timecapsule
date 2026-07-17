require("dotenv").config();
const express = require("express");
const path = require("path");
const connectDB = require("./config/db");

const pageRoutes = require("./routes/pageRoutes");
const capsuleRoutes = require("./routes/capsuleRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// View engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Routes
app.use("/", pageRoutes);
app.use("/api", capsuleRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render("404", { page: "404" });
});

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`🚀 Digital Time Capsule running at http://localhost:${PORT}`);
  });
}

start();

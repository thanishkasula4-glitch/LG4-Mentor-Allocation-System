require("dotenv").config({ quiet: true });
const dns = require("dns");
const express = require("express");
const mongoose = require("mongoose");

// Project-specific safeguard: On some Windows setups Node defaults to 127.0.0.1 for DNS,
// which breaks MongoDB Atlas SRV lookups unless public DNS servers are set as a fallback.
const configureDnsForAtlas = () => {
  const servers = dns.getServers();
  let onlyLoopback = true;

  for (let i = 0; i < servers.length; i++) {
    if (servers[i] !== "127.0.0.1" && servers[i] !== "::1") {
      onlyLoopback = false;
      break;
    }
  }

  if (onlyLoopback) {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  }
};

configureDnsForAtlas();

const authRoutes = require("./routes/auth");
const recordRoutes = require("./routes/records");
const User = require("./models/user");
const Student = require("./models/student");

const app = express();

// Parse incoming JSON request bodies.
app.use(express.json());

// Mount authentication and record routes.
app.use(authRoutes);
app.use(recordRoutes);

// Handle unknown routes that did not match any endpoint above.
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

// Centralized error handler: catches controller next(error) calls and malformed JSON.
app.use((error, req, res, next) => {
  if (error.code === 11000) {
    if (error.keyPattern && error.keyPattern.rollNo) {
      return res.status(409).json({
        message: "This roll number is already registered",
      });
    }
    return res.status(409).json({
      message: "This email is already registered",
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError" ||
    error.type === "entity.parse.failed"
  ) {
    return res.status(400).json({
      message: "Invalid request data",
    });
  }

  console.error("Server error:", error.name);
  return res.status(500).json({
    message: "Internal server error",
  });
});

// Connect to MongoDB Atlas first, initialize unique indexes, and start Express on port 3000.
const startServer = async () => {
  const mongoUrl = process.env.MONGODB_URL;
  const jwtSecret = process.env.JWT_SECRET;

  if (!mongoUrl || !jwtSecret || jwtSecret.trim() === "") {
    console.error("Set MONGODB_URL and JWT_SECRET in the local .env file.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(mongoUrl, { dbName: "mentor_allocation" });
    await User.init();
    await Student.init();
    app.listen(3000, () => {
      console.log("Mentor Allocation API running on port 3000");
    });
  } catch (error) {
    console.error("Startup failed:", error.name);
    await mongoose.disconnect();
    process.exitCode = 1;
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;

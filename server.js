require("dotenv").config({ quiet: true });
const dns = require("dns");
const express = require("express");
const path = require("path");
const mongoose = require("mongoose");

if (dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
const authRoutes = require("./routes/auth");
const recordRoutes = require("./routes/records");
const User = require("./models/user");
const Student = require("./models/student");

const app = express();
app.use(express.json());

// Hosted React frontend calls the same Express service via /api.
app.get("/healthz", (request, response) => {
  const ready = mongoose.connection.readyState === 1;
  response.status(ready ? 200 : 503).json({ status: ready ? "ok" : "unavailable" });
});
app.use("/api", authRoutes, recordRoutes, (request, response) => {
  response.status(404).json({ message: "Route not found" });
});
app.use(express.static(path.join(__dirname, "frontend", "dist")));

// Preserve the existing API paths for local development and Postman.
app.use(authRoutes);
app.use(recordRoutes);

app.use((request, response) => {
  response.status(404).json({ message: "Route not found" });
});

app.use((error, request, response, next) => {
  if (error.code === 11000) {
    const message = error.keyPattern?.rollNo
      ? "This roll number is already registered"
      : "This email is already registered";
    return response.status(409).json({ message });
  }
  if (error.name === "ValidationError" || error.name === "CastError" || error.type === "entity.parse.failed") {
    return response.status(400).json({ message: "Invalid request data" });
  }
  console.error("Server error:", error.name);
  response.status(500).json({ message: "Internal server error" });
});

async function startServer() {
  if (!process.env.MONGODB_URL || !process.env.JWT_SECRET?.trim()) {
    console.error("Set MONGODB_URL and JWT_SECRET in the local .env file.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URL, { dbName: "mentor_allocation" });
    await User.init();
    await Student.init();
    const port = Number(process.env.PORT || 3000);
    app.listen(port, "0.0.0.0", () => console.log(`Mentor Allocation API running on port ${port}`));
  } catch (error) {
    console.error("Startup failed:", error.name);
    await mongoose.disconnect();
    process.exitCode = 1;
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;

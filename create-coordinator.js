require("dotenv").config({ quiet: true });
const dns = require("dns");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/user");

if (dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

async function createCoordinator() {
  const { MONGODB_URL, COORDINATOR_EMAIL, COORDINATOR_PASSWORD } = process.env;
  if (!MONGODB_URL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(COORDINATOR_EMAIL || "")
    || !COORDINATOR_PASSWORD || COORDINATOR_PASSWORD.length < 8
    || Buffer.byteLength(COORDINATOR_PASSWORD, "utf8") > 72) {
    console.error("Set MONGODB_URL, COORDINATOR_EMAIL and a valid COORDINATOR_PASSWORD.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(MONGODB_URL, { dbName: "mentor_allocation" });
    await User.init();
    await User.create({
      email: COORDINATOR_EMAIL.toLowerCase(),
      password: await bcrypt.hash(COORDINATOR_PASSWORD, 10),
      role: "coordinator",
    });
    console.log("Coordinator created.");
  } catch (error) {
    console.error(error.code === 11000 ? "That email is already registered." : "Coordinator setup failed: " + error.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createCoordinator();

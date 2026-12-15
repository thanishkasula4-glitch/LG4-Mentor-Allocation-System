require("dotenv").config({ quiet: true });
const dns = require("dns");
const mongoose = require("mongoose");

if (dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

async function checkConnection() {
  if (!process.env.MONGODB_URL) {
    console.error("Set MONGODB_URL in the local .env file.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URL, {
      dbName: "mentor_allocation",
    });
    await mongoose.connection.db.command({ ping: 1 });
    console.log("Connected to MongoDB:", mongoose.connection.name);
  } catch (error) {
    console.error("MongoDB connection failed:", error.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

checkConnection();

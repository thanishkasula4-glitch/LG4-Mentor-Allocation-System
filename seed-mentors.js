require("dotenv").config({ quiet: true });
const dns = require("dns");
const mongoose = require("mongoose");
const Mentor = require("./models/mentor");

if (dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const MENTORS = [
  { name: "Dr. Ramesh Kumar" },
  { name: "Prof. Lakshmi Devi" },
  { name: "Dr. Srinivas Reddy" },
  { name: "Prof. Priya Sharma" },
  { name: "Dr. Suresh Varma" },
];

async function seedMentors() {
  if (!process.env.MONGODB_URL) {
    console.error("Set MONGODB_URL in the local .env file.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URL, { dbName: "mentor_allocation" });

    let inserted = 0;
    let skipped = 0;

    for (const mentor of MENTORS) {
      if (await Mentor.exists({ name: mentor.name })) {
        skipped += 1;
        continue;
      }
      await Mentor.create(mentor);
      inserted += 1;
    }

    const total = await Mentor.countDocuments();
    console.log(`Seed complete. Inserted: ${inserted}, Skipped: ${skipped}, Total mentors: ${total}, Total capacity: ${total * 8}`);
  } catch (error) {
    console.error("Mentor seeding failed:", error.name, error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedMentors();
}

module.exports = { MENTORS, seedMentors };

require("dotenv").config({ quiet: true });
const dns = require("dns");
const mongoose = require("mongoose");
const Student = require("./models/student");

if (dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const STUDENTS = [
  // CSE GEN (10)
  { name: "Aarav Sharma", rollNo: "252U1R4821", className: "CSE GEN", mentor: null },
  { name: "Ananya Reddy", rollNo: "252U1R7394", className: "CSE GEN", mentor: null },
  { name: "Rohan Kulkarni", rollNo: "252U1R1058", className: "CSE GEN", mentor: null },
  { name: "Diya Nair", rollNo: "252U1R6247", className: "CSE GEN", mentor: null },
  { name: "Karthik Varma", rollNo: "252U1R9135", className: "CSE GEN", mentor: null },
  { name: "Sneha Patel", rollNo: "252U1R3482", className: "CSE GEN", mentor: null },
  { name: "Vikramaditya Rao", rollNo: "252U1R5719", className: "CSE GEN", mentor: null },
  { name: "Meera Iyer", rollNo: "252U1R8063", className: "CSE GEN", mentor: null },
  { name: "Aditya Deshmukh", rollNo: "252U1R2946", className: "CSE GEN", mentor: null },
  { name: "Pooja Joshi", rollNo: "252U1R6510", className: "CSE GEN", mentor: null },

  // CSE MIML (10)
  { name: "Siddharth Verma", rollNo: "252U1R3814", className: "CSE MIML", mentor: null },
  { name: "Kavya Menon", rollNo: "252U1R9472", className: "CSE MIML", mentor: null },
  { name: "Arjun Choudhary", rollNo: "252U1R1629", className: "CSE MIML", mentor: null },
  { name: "Niharika Gupta", rollNo: "252U1R5083", className: "CSE MIML", mentor: null },
  { name: "Pranav Malhotra", rollNo: "252U1R7741", className: "CSE MIML", mentor: null },
  { name: "Ishita Chatterjee", rollNo: "252U1R2395", className: "CSE MIML", mentor: null },
  { name: "Harsha Vardhan", rollNo: "252U1R8607", className: "CSE MIML", mentor: null },
  { name: "Tanvi Saxena", rollNo: "252U1R4152", className: "CSE MIML", mentor: null },
  { name: "Nikhil Bansal", rollNo: "252U1R6938", className: "CSE MIML", mentor: null },
  { name: "Rhea Kulkarni", rollNo: "252U1R1276", className: "CSE MIML", mentor: null },

  // Normal CSE (10)
  { name: "Devansh Mishra", rollNo: "252U1R5491", className: "Normal CSE", mentor: null },
  { name: "Shreya Krishnan", rollNo: "252U1R8236", className: "Normal CSE", mentor: null },
  { name: "Yashwant Naidu", rollNo: "252U1R2704", className: "Normal CSE", mentor: null },
  { name: "Aditi Srivastava", rollNo: "252U1R6189", className: "Normal CSE", mentor: null },
  { name: "Manish Tiwari", rollNo: "252U1R9520", className: "Normal CSE", mentor: null },
  { name: "Nandini Hegde", rollNo: "252U1R3047", className: "Normal CSE", mentor: null },
  { name: "Surya Prakash", rollNo: "252U1R7813", className: "Normal CSE", mentor: null },
  { name: "Bhavya Agarwal", rollNo: "252U1R4675", className: "Normal CSE", mentor: null },
  { name: "Rahul Deshpande", rollNo: "252U1R1398", className: "Normal CSE", mentor: null },
  { name: "Keerthana Prasad", rollNo: "252U1R8942", className: "Normal CSE", mentor: null },

  // CSE COMTOM (10)
  { name: "Abhinav Bhat", rollNo: "252U1R7125", className: "CSE COMTOM", mentor: null },
  { name: "Sahana Murthy", rollNo: "252U1R3658", className: "CSE COMTOM", mentor: null },
  { name: "Varun Kapoor", rollNo: "252U1R9014", className: "CSE COMTOM", mentor: null },
  { name: "Lakshmi Narayanan", rollNo: "252U1R2489", className: "CSE COMTOM", mentor: null },
  { name: "Tejaswini Goud", rollNo: "252U1R5937", className: "CSE COMTOM", mentor: null },
  { name: "Gaurav Shetty", rollNo: "252U1R8371", className: "CSE COMTOM", mentor: null },
  { name: "Pallavi Kulkarni", rollNo: "252U1R1546", className: "CSE COMTOM", mentor: null },
  { name: "Kunal Rajpurohit", rollNo: "252U1R6802", className: "CSE COMTOM", mentor: null },
  { name: "Swathi Subramanian", rollNo: "252U1R4269", className: "CSE COMTOM", mentor: null },
  { name: "Vivek Chawla", rollNo: "252U1R9753", className: "CSE COMTOM", mentor: null },
];

async function seedStudents() {
  if (!process.env.MONGODB_URL) {
    console.error("Set MONGODB_URL in the local .env file.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URL, { dbName: "mentor_allocation" });
    await Student.init();

    let inserted = 0;
    let skipped = 0;

    for (const student of STUDENTS) {
      if (await Student.exists({ rollNo: student.rollNo })) {
        skipped += 1;
        continue;
      }
      await Student.create(student);
      inserted += 1;
    }

    const total = await Student.countDocuments();
    console.log(`Seed complete. Inserted: ${inserted}, Skipped: ${skipped}, Total students: ${total}`);
  } catch (error) {
    console.error("Student seeding failed:", error.name, error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seedStudents();
}

module.exports = { STUDENTS, seedStudents };

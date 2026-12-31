const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  // Project-specific safeguard: sparse unique allows legacy students without rollNo.
  rollNo: {
    type: String,
    trim: true,
    uppercase: true,
    unique: true,
    sparse: true,
    match: [/^252U1R\d{4}$/, "Roll number must match 252U1R followed by 4 digits"],
  },
  className: {
    type: String,
    trim: true,
    enum: {
      values: ["CSE GEN", "CSE MIML", "Normal CSE", "CSE COMTOM"],
      message: "Class name must be CSE GEN, CSE MIML, Normal CSE, or CSE COMTOM",
    },
  },
  mentor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Mentor",
    default: null,
  },
});

module.exports = mongoose.model("Student", studentSchema);

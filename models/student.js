const mongoose = require("mongoose");

const CLASS_NAMES = ["CSE GEN", "CSE MIML", "Normal CSE", "CSE COMTOM"];
const ROLL_NO_PATTERN = /^252U1R\d{4}$/;

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  rollNo: {
    type: String,
    trim: true,
    uppercase: true,
    unique: true,
    sparse: true,
    match: [ROLL_NO_PATTERN, "Roll number must match 252U1R followed by 4 digits"],
  },
  className: {
    type: String,
    trim: true,
    enum: {
      values: CLASS_NAMES,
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
module.exports.CLASS_NAMES = CLASS_NAMES;
module.exports.ROLL_NO_PATTERN = ROLL_NO_PATTERN;

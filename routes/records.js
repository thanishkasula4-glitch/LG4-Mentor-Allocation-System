const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const { authenticateToken, coordinatorOnly } = require("../middleware/auth");
const {
  getAllStudents,
  createStudent,
  getStudentById,
  updateStudent,
  deleteStudent,
  assignMentor,
} = require("../controllers/studentController");
const {
  getAllMentors,
  createMentor,
  getMentorById,
  updateMentor,
  deleteMentor,
} = require("../controllers/mentorController");

// Checks that :id is a valid MongoDB ObjectId before running the controller.
const validateRecordId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid record ID",
    });
  }

  next();
};

// Student routes (regular users can read; only coordinators can write or assign).
router.get("/students", authenticateToken, getAllStudents);
router.post("/students", authenticateToken, coordinatorOnly, createStudent);
router.get("/students/:id", authenticateToken, validateRecordId, getStudentById);
router.put("/students/:id", authenticateToken, validateRecordId, coordinatorOnly, updateStudent);
router.delete("/students/:id", authenticateToken, validateRecordId, coordinatorOnly, deleteStudent);
router.put("/students/:id/mentor", authenticateToken, validateRecordId, coordinatorOnly, assignMentor);

// Mentor routes (regular users can read; only coordinators can write or delete).
router.get("/mentors", authenticateToken, getAllMentors);
router.post("/mentors", authenticateToken, coordinatorOnly, createMentor);
router.get("/mentors/:id", authenticateToken, validateRecordId, getMentorById);
router.put("/mentors/:id", authenticateToken, validateRecordId, coordinatorOnly, updateMentor);
router.delete("/mentors/:id", authenticateToken, validateRecordId, coordinatorOnly, deleteMentor);

module.exports = router;

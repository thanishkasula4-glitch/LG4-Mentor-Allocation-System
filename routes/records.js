const express = require("express");
const mongoose = require("mongoose");
const { authenticateToken, coordinatorOnly } = require("../middleware/auth");
const {
  listStudents,
  createStudent,
  getStudent,
  updateStudent,
  deleteStudent,
  assignMentor,
} = require("../controllers/studentController");
const {
  listMentors,
  createMentor,
  getMentor,
  updateMentor,
  deleteMentor,
} = require("../controllers/mentorController");

const router = express.Router();

router.use(authenticateToken);

router.param("id", (request, response, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return response.status(400).json({ message: "Invalid record ID" });
  }
  next();
});

router.get("/students", listStudents);
router.post("/students", coordinatorOnly, createStudent);
router.get("/students/:id", getStudent);
router.put("/students/:id", coordinatorOnly, updateStudent);
router.delete("/students/:id", coordinatorOnly, deleteStudent);
router.put("/students/:id/mentor", coordinatorOnly, assignMentor);

router.get("/mentors", listMentors);
router.post("/mentors", coordinatorOnly, createMentor);
router.get("/mentors/:id", getMentor);
router.put("/mentors/:id", coordinatorOnly, updateMentor);
router.delete("/mentors/:id", coordinatorOnly, deleteMentor);

module.exports = router;

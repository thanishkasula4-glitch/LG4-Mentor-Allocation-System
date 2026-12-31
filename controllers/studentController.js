const mongoose = require("mongoose");
const Student = require("../models/student");
const Mentor = require("../models/mentor");
const { isAssignmentBusy, setAssignmentBusy } = require("./mentorController");

const ALLOWED_CLASSES = ["CSE GEN", "CSE MIML", "Normal CSE", "CSE COMTOM"];
const ROLL_NUMBER_PATTERN = /^252U1R\d{4}$/;
const MENTOR_CAPACITY = 8;

// Validates student name and optional rollNo / className (ignores any mentor field).
const validateStudentData = (body) => {
  if (!body || typeof body.name !== "string") {
    return { error: "Name is required" };
  }

  const trimmedName = body.name.trim();
  if (trimmedName === "") {
    return { error: "Name is required" };
  }

  const studentData = { name: trimmedName };

  if (body.rollNo !== undefined) {
    if (typeof body.rollNo !== "string") {
      return { error: "Roll number must be 252U1R followed by 4 digits" };
    }
    const cleanRollNo = body.rollNo.trim().toUpperCase();
    if (!ROLL_NUMBER_PATTERN.test(cleanRollNo)) {
      return { error: "Roll number must be 252U1R followed by 4 digits" };
    }
    studentData.rollNo = cleanRollNo;
  }

  if (body.className !== undefined) {
    if (typeof body.className !== "string") {
      return { error: "Class name must be CSE GEN, CSE MIML, Normal CSE, or CSE COMTOM" };
    }
    const cleanClassName = body.className.trim();
    if (!ALLOWED_CLASSES.includes(cleanClassName)) {
      return { error: "Class name must be CSE GEN, CSE MIML, Normal CSE, or CSE COMTOM" };
    }
    studentData.className = cleanClassName;
  }

  return { data: studentData };
};

// Gets all students.
const getAllStudents = async (req, res, next) => {
  try {
    const students = await Student.find();
    res.status(200).json(students);
  } catch (error) {
    next(error);
  }
};

// Creates a new student (mentor stays null initially).
const createStudent = async (req, res, next) => {
  try {
    const validation = validateStudentData(req.body);

    if (validation.error) {
      return res.status(400).json({
        message: validation.error,
      });
    }

    if (validation.data.rollNo) {
      const existingRoll = await Student.findOne({
        rollNo: validation.data.rollNo,
      });
      if (existingRoll) {
        return res.status(409).json({
          message: "This roll number is already registered",
        });
      }
    }

    const createdStudent = await Student.create(validation.data);
    res.status(201).json(createdStudent);
  } catch (error) {
    next(error);
  }
};

// Gets one student by ID.
const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        message: "Record not found",
      });
    }

    res.status(200).json(student);
  } catch (error) {
    next(error);
  }
};

// Updates a student's name and optional rollNo / className (cannot change mentor).
const updateStudent = async (req, res, next) => {
  try {
    const validation = validateStudentData(req.body);

    if (validation.error) {
      return res.status(400).json({
        message: validation.error,
      });
    }

    if (validation.data.rollNo) {
      const existingRoll = await Student.findOne({
        rollNo: validation.data.rollNo,
      });
      if (existingRoll && existingRoll.id !== req.params.id) {
        return res.status(409).json({
          message: "This roll number is already registered",
        });
      }
    }

    // returnDocument: "after" returns the updated student document.
    const updatedStudent = await Student.findByIdAndUpdate(
      req.params.id,
      validation.data,
      { returnDocument: "after", runValidators: true }
    );

    if (!updatedStudent) {
      return res.status(404).json({
        message: "Record not found",
      });
    }

    res.status(200).json(updatedStudent);
  } catch (error) {
    next(error);
  }
};

// Deletes a student by ID.
const deleteStudent = async (req, res, next) => {
  try {
    const deletedStudent = await Student.findByIdAndDelete(req.params.id);

    if (!deletedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
};

// Assigns a mentor to an unassigned student while enforcing 1-mentor and 8-mentee rules.
const assignMentor = async (req, res, next) => {
  if (isAssignmentBusy()) {
    return res.status(409).json({
      message: "Another assignment or mentor deletion is in progress. Try again.",
    });
  }

  setAssignmentBusy(true);
  try {
    let mentorId = null;
    if (req.body) {
      mentorId = req.body.mentorId;
    }

    if (typeof mentorId !== "string" || !mongoose.Types.ObjectId.isValid(mentorId)) {
      return res.status(400).json({
        message: "A valid mentor ID is required",
      });
    }

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    // Rule: Each student can have only one mentor.
    if (student.mentor) {
      return res.status(409).json({
        message: "Student already has a mentor",
      });
    }

    const mentor = await Mentor.findById(mentorId);
    if (!mentor) {
      return res.status(404).json({
        message: "Mentor not found",
      });
    }

    // Rule: Each mentor can have at most 8 assigned students.
    const currentMenteeCount = await Student.countDocuments({
      mentor: mentorId,
    });

    if (currentMenteeCount >= MENTOR_CAPACITY) {
      return res.status(409).json({
        message: "This mentor already has 8 mentees",
      });
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      student.id,
      { mentor: mentorId },
      { returnDocument: "after" }
    );

    if (!updatedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.status(200).json(updatedStudent);
  } catch (error) {
    next(error);
  } finally {
    setAssignmentBusy(false);
  }
};

module.exports = {
  getAllStudents,
  createStudent,
  getStudentById,
  updateStudent,
  deleteStudent,
  assignMentor,
};

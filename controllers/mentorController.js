const Mentor = require("../models/mentor");
const Student = require("../models/student");

// Project-specific safeguard: shared flag preventing simultaneous mentor assignments
// and mentor deletions from exceeding the 8-mentee capacity limit in one server process.
let assignmentInProgress = false;

const isAssignmentBusy = () => {
  return assignmentInProgress;
};

const setAssignmentBusy = (isBusy) => {
  assignmentInProgress = isBusy;
};

// Checks that the mentor name is a non-empty string.
const validateMentorName = (body) => {
  if (!body || typeof body.name !== "string") {
    return null;
  }

  const trimmedName = body.name.trim();
  if (trimmedName === "") {
    return null;
  }

  return trimmedName;
};

// Gets all mentors.
const getAllMentors = async (req, res, next) => {
  try {
    const mentors = await Mentor.find();
    res.status(200).json(mentors);
  } catch (error) {
    next(error);
  }
};

// Creates a new mentor.
const createMentor = async (req, res, next) => {
  try {
    const validName = validateMentorName(req.body);

    if (!validName) {
      return res.status(400).json({
        message: "Name is required",
      });
    }

    const createdMentor = await Mentor.create({
      name: validName,
    });

    res.status(201).json(createdMentor);
  } catch (error) {
    next(error);
  }
};

// Gets one mentor by ID.
const getMentorById = async (req, res, next) => {
  try {
    const mentor = await Mentor.findById(req.params.id);

    if (!mentor) {
      return res.status(404).json({
        message: "Record not found",
      });
    }

    res.status(200).json(mentor);
  } catch (error) {
    next(error);
  }
};

// Updates a mentor by ID.
const updateMentor = async (req, res, next) => {
  try {
    const validName = validateMentorName(req.body);

    if (!validName) {
      return res.status(400).json({
        message: "Name is required",
      });
    }

    // returnDocument: "after" returns the updated mentor document.
    const updatedMentor = await Mentor.findByIdAndUpdate(
      req.params.id,
      { name: validName },
      { returnDocument: "after", runValidators: true }
    );

    if (!updatedMentor) {
      return res.status(404).json({
        message: "Record not found",
      });
    }

    res.status(200).json(updatedMentor);
  } catch (error) {
    next(error);
  }
};

// Deletes a mentor only when no student is assigned to them.
const deleteMentor = async (req, res, next) => {
  if (isAssignmentBusy()) {
    return res.status(409).json({
      message: "Another assignment or mentor deletion is in progress. Try again.",
    });
  }

  setAssignmentBusy(true);
  try {
    const assignedStudent = await Student.findOne({
      mentor: req.params.id,
    });

    if (assignedStudent) {
      return res.status(409).json({
        message: "This mentor still has assigned students",
      });
    }

    const deletedMentor = await Mentor.findByIdAndDelete(req.params.id);

    if (!deletedMentor) {
      return res.status(404).json({
        message: "Mentor not found",
      });
    }

    res.sendStatus(204);
  } catch (error) {
    next(error);
  } finally {
    setAssignmentBusy(false);
  }
};

module.exports = {
  getAllMentors,
  createMentor,
  getMentorById,
  updateMentor,
  deleteMentor,
  isAssignmentBusy,
  setAssignmentBusy,
};

const mongoose = require("mongoose");
const Student = require("../models/student");
const Mentor = require("../models/mentor");
const { withAssignmentGuard } = require("./mentorController");

const { CLASS_NAMES, ROLL_NO_PATTERN } = Student;
const MENTOR_CAPACITY = 8;

function parseStudentPayload(body) {
  const { name, rollNo, className } = body || {};
  if (typeof name !== "string" || !name.trim()) {
    return { error: "Name is required" };
  }

  const data = { name: name.trim() };

  if (rollNo !== undefined) {
    if (typeof rollNo !== "string" || !ROLL_NO_PATTERN.test(rollNo.trim().toUpperCase())) {
      return { error: "Roll number must be 252U1R followed by 4 digits" };
    }
    data.rollNo = rollNo.trim().toUpperCase();
  }

  if (className !== undefined) {
    if (typeof className !== "string" || !CLASS_NAMES.includes(className.trim())) {
      return { error: "Class name must be CSE GEN, CSE MIML, Normal CSE, or CSE COMTOM" };
    }
    data.className = className.trim();
  }

  return { data };
}

async function listStudents(request, response) {
  response.json(await Student.find());
}

async function createStudent(request, response) {
  const { data, error } = parseStudentPayload(request.body);
  if (error) {
    return response.status(400).json({ message: error });
  }
  response.status(201).json(await Student.create(data));
}

async function getStudent(request, response) {
  const student = await Student.findById(request.params.id);
  if (!student) {
    return response.status(404).json({ message: "Record not found" });
  }
  response.json(student);
}

async function updateStudent(request, response) {
  const { data, error } = parseStudentPayload(request.body);
  if (error) {
    return response.status(400).json({ message: error });
  }

  const student = await Student.findByIdAndUpdate(
    request.params.id,
    data,
    { returnDocument: "after", runValidators: true }
  );
  if (!student) {
    return response.status(404).json({ message: "Record not found" });
  }
  response.json(student);
}

async function deleteStudent(request, response) {
  const student = await Student.findByIdAndDelete(request.params.id);
  if (!student) {
    return response.status(404).json({ message: "Student not found" });
  }
  response.sendStatus(204);
}

async function assignMentor(request, response) {
  return withAssignmentGuard(response, async () => {
    const { mentorId } = request.body || {};
    if (!mongoose.isObjectIdOrHexString(mentorId)) {
      return response.status(400).json({ message: "A valid mentor ID is required" });
    }

    const student = await Student.findById(request.params.id);
    if (!student) {
      return response.status(404).json({ message: "Student not found" });
    }
    if (student.mentor) {
      return response.status(409).json({ message: "Student already has a mentor" });
    }
    if (!(await Mentor.exists({ _id: mentorId }))) {
      return response.status(404).json({ message: "Mentor not found" });
    }
    if ((await Student.countDocuments({ mentor: mentorId })) >= MENTOR_CAPACITY) {
      return response.status(409).json({ message: "This mentor already has 8 mentees" });
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      student.id,
      { mentor: mentorId },
      { returnDocument: "after" }
    );
    if (!updatedStudent) {
      return response.status(404).json({ message: "Student not found" });
    }
    return response.json(updatedStudent);
  });
}

module.exports = {
  listStudents,
  createStudent,
  getStudent,
  updateStudent,
  deleteStudent,
  assignMentor,
};

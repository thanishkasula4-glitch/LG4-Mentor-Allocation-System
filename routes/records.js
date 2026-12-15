const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/student");
const Mentor = require("../models/mentor");
const { authenticateToken, coordinatorOnly } = require("../middleware/auth");

const { CLASS_NAMES, ROLL_NO_PATTERN } = Student;

function parseRecordPayload(path, body) {
  const { name, rollNo, className } = body || {};
  if (typeof name !== "string" || !name.trim()) {
    return { error: "Name is required" };
  }

  const data = { name: name.trim() };
  if (path !== "/students") {
    return { data };
  }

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

const router = express.Router();
const MENTOR_CAPACITY = 8;
let assignmentInProgress = false;

router.use(authenticateToken);

// This flag prevents overlapping assignment and mentor deletion in one server process.
// Keep the count and assignment together, including when deleting a mentor.
async function protectAssignment(request, response) {
  if (assignmentInProgress) {
    return response.status(409).json({ message: "Another assignment or mentor deletion is in progress. Try again." });
  }

  assignmentInProgress = true;
  try {
    if (request.method === "DELETE") {
      if (await Student.exists({ mentor: request.params.id })) {
        return response.status(409).json({ message: "This mentor still has assigned students" });
      }

      const mentor = await Mentor.findByIdAndDelete(request.params.id);
      if (!mentor) {
        return response.status(404).json({ message: "Mentor not found" });
      }
      return response.sendStatus(204);
    }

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
      student.id, { mentor: mentorId }, { returnDocument: "after" }
    );
    if (!updatedStudent) {
      return response.status(404).json({ message: "Student not found" });
    }
    response.json(updatedStudent);
  } finally {
    assignmentInProgress = false;
  }
}

router.param("id", (request, response, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return response.status(400).json({ message: "Invalid record ID" });
  }
  next();
});

router.put("/students/:id/mentor", coordinatorOnly, protectAssignment);
router.delete("/mentors/:id", coordinatorOnly, protectAssignment);

for (const [path, Model] of [["/students", Student], ["/mentors", Mentor]]) {
  router.get(path, async (request, response) => {
    response.json(await Model.find());
  });

  router.post(path, coordinatorOnly, async (request, response) => {
    const { data, error } = parseRecordPayload(path, request.body);
    if (error) {
      return response.status(400).json({ message: error });
    }
    response.status(201).json(await Model.create(data));
  });

  router.get(path + "/:id", async (request, response) => {
    const record = await Model.findById(request.params.id);
    if (!record) {
      return response.status(404).json({ message: "Record not found" });
    }
    response.json(record);
  });

  router.put(path + "/:id", coordinatorOnly, async (request, response) => {
    const { data, error } = parseRecordPayload(path, request.body);
    if (error) {
      return response.status(400).json({ message: error });
    }
    const record = await Model.findByIdAndUpdate(
      request.params.id, data, { returnDocument: "after", runValidators: true }
    );
    if (!record) {
      return response.status(404).json({ message: "Record not found" });
    }
    response.json(record);
  });
}

router.delete("/students/:id", coordinatorOnly, async (request, response) => {
  const student = await Student.findByIdAndDelete(request.params.id);
  if (!student) {
    return response.status(404).json({ message: "Student not found" });
  }
  response.sendStatus(204);
});

module.exports = router;


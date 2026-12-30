const Mentor = require("../models/mentor");
const Student = require("../models/student");

let assignmentInProgress = false;

// This shared flag prevents overlapping mentor assignments and deletions in one server process.
async function withAssignmentGuard(response, task) {
  if (assignmentInProgress) {
    return response.status(409).json({ message: "Another assignment or mentor deletion is in progress. Try again." });
  }

  assignmentInProgress = true;
  try {
    return await task();
  } finally {
    assignmentInProgress = false;
  }
}

function parseMentorPayload(body) {
  const { name } = body || {};
  if (typeof name !== "string" || !name.trim()) {
    return { error: "Name is required" };
  }
  return { data: { name: name.trim() } };
}

async function listMentors(request, response) {
  response.json(await Mentor.find());
}

async function createMentor(request, response) {
  const { data, error } = parseMentorPayload(request.body);
  if (error) {
    return response.status(400).json({ message: error });
  }
  response.status(201).json(await Mentor.create(data));
}

async function getMentor(request, response) {
  const mentor = await Mentor.findById(request.params.id);
  if (!mentor) {
    return response.status(404).json({ message: "Record not found" });
  }
  response.json(mentor);
}

async function updateMentor(request, response) {
  const { data, error } = parseMentorPayload(request.body);
  if (error) {
    return response.status(400).json({ message: error });
  }

  const mentor = await Mentor.findByIdAndUpdate(
    request.params.id,
    data,
    { returnDocument: "after", runValidators: true }
  );
  if (!mentor) {
    return response.status(404).json({ message: "Record not found" });
  }
  response.json(mentor);
}

async function deleteMentor(request, response) {
  return withAssignmentGuard(response, async () => {
    if (await Student.exists({ mentor: request.params.id })) {
      return response.status(409).json({ message: "This mentor still has assigned students" });
    }

    const mentor = await Mentor.findByIdAndDelete(request.params.id);
    if (!mentor) {
      return response.status(404).json({ message: "Mentor not found" });
    }
    return response.sendStatus(204);
  });
}

module.exports = {
  listMentors,
  createMentor,
  getMentor,
  updateMentor,
  deleteMentor,
  withAssignmentGuard,
};

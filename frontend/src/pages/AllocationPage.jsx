import { useMemo, useState } from "react";
import { apiRequest, CLASS_NAMES, MENTOR_CAPACITY } from "../api";

export default function AllocationPage({
  students,
  mentors,
  token,
  userRole,
  onUnauthorized,
  onDataChanged,
  onNotify,
}) {
  const [selectedClass, setSelectedClass] = useState("ALL");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedMentorId, setSelectedMentorId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const mentorCounts = useMemo(() => {
    const counts = new Map();
    for (const mentor of mentors) {
      counts.set(mentor._id, 0);
    }
    for (const student of students) {
      if (student.mentor && counts.has(student.mentor)) {
        counts.set(student.mentor, counts.get(student.mentor) + 1);
      }
    }
    return counts;
  }, [mentors, students]);

  const unallocatedStudents = useMemo(() => {
    return students.filter((student) => {
      if (student.mentor) return false;
      if (selectedClass === "ALL") return true;
      if (selectedClass === "LEGACY") return !student.className;
      return student.className === selectedClass;
    });
  }, [students, selectedClass]);

  const selectedStudent = useMemo(
    () => unallocatedStudents.find((s) => s._id === selectedStudentId) || null,
    [unallocatedStudents, selectedStudentId]
  );

  const selectedMentor = useMemo(
    () => mentors.find((m) => m._id === selectedMentorId) || null,
    [mentors, selectedMentorId]
  );

  const selectedMentorUsed = selectedMentor ? mentorCounts.get(selectedMentor._id) || 0 : 0;
  const selectedMentorRemaining = selectedMentor ? Math.max(0, MENTOR_CAPACITY - selectedMentorUsed) : 0;

  if (userRole !== "coordinator") {
    return (
      <section className="page-section">
        <div className="panel">
          <h2>Access Restricted</h2>
          <p className="muted-note">
            Only authenticated coordinator accounts can access mentor allocation.
          </p>
        </div>
      </section>
    );
  }

  async function handleAssign(event) {
    event.preventDefault();
    setError("");

    if (!selectedStudent) {
      setError("Select an unallocated student first.");
      return;
    }
    if (!selectedMentor) {
      setError("Select an available mentor.");
      return;
    }
    if (selectedMentorRemaining <= 0) {
      setError("This mentor already has 8 mentees and cannot be selected.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(`/students/${selectedStudent._id}/mentor`, {
        method: "PUT",
        body: { mentorId: selectedMentor._id },
        token,
        onUnauthorized,
      });
      await onDataChanged();
      onNotify("success", `Assigned "${selectedStudent.name}" to "${selectedMentor.name}".`);
      setSelectedStudentId("");
      setSelectedMentorId("");
    } catch (err) {
      setError(err.message);
      onNotify("error", err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h2>Mentor Allocation</h2>
          <p>Coordinator-only assignment. One mentor per student, maximum {MENTOR_CAPACITY} mentees per mentor.</p>
        </div>
      </div>

      <div className="panel">
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleAssign} className="allocation-grid" noValidate>
          <div className="field">
            <label htmlFor="alloc-class">1. Filter by Class</label>
            <select
              id="alloc-class"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedStudentId("");
              }}
              disabled={submitting}
            >
              <option value="ALL">All Classes</option>
              {CLASS_NAMES.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
              <option value="LEGACY">Legacy / No Class</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="alloc-student">2. Select Unallocated Student</label>
            <select
              id="alloc-student"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={submitting}
              required
            >
              <option value="">-- Choose student ({unallocatedStudents.length} available) --</option>
              {unallocatedStudents.map((student) => (
                <option key={student._id} value={student._id}>
                  {student.name}{student.rollNo ? ` (${student.rollNo})` : ""} — {student.className || "Legacy"}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="alloc-mentor">3. Select Available Mentor</label>
            <select
              id="alloc-mentor"
              value={selectedMentorId}
              onChange={(e) => setSelectedMentorId(e.target.value)}
              disabled={submitting}
              required
            >
              <option value="">-- Choose mentor --</option>
              {mentors.map((mentor) => {
                const used = mentorCounts.get(mentor._id) || 0;
                const remaining = Math.max(0, MENTOR_CAPACITY - used);
                const isFull = remaining === 0;
                return (
                  <option key={mentor._id} value={mentor._id} disabled={isFull}>
                    {mentor.name} — {isFull ? `Full (${used}/${MENTOR_CAPACITY})` : `${remaining} of ${MENTOR_CAPACITY} places left`}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="allocation-summary">
            <div className="summary-box">
              <h4>Selected Student</h4>
              {selectedStudent ? (
                <dl className="summary-dl">
                  <div><dt>Name</dt><dd>{selectedStudent.name}</dd></div>
                  <div><dt>Roll No</dt><dd>{selectedStudent.rollNo || "Legacy (N/A)"}</dd></div>
                  <div><dt>Class</dt><dd>{selectedStudent.className || "Legacy (N/A)"}</dd></div>
                </dl>
              ) : (
                <p className="muted-note">No student selected yet.</p>
              )}
            </div>

            <div className="summary-box">
              <h4>Selected Mentor</h4>
              {selectedMentor ? (
                <dl className="summary-dl">
                  <div><dt>Mentor</dt><dd>{selectedMentor.name}</dd></div>
                  <div><dt>Assigned</dt><dd>{selectedMentorUsed} / {MENTOR_CAPACITY}</dd></div>
                  <div><dt>Remaining Capacity</dt><dd>{selectedMentorRemaining} places</dd></div>
                </dl>
              ) : (
                <p className="muted-note">No mentor selected yet.</p>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !selectedStudent || !selectedMentor || selectedMentorRemaining <= 0}
            >
              {submitting ? "Assigning..." : "Assign Mentor"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

import { useMemo, useState } from "react";
import { apiRequest, CLASS_NAMES } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";

const EMPTY_FORM = { name: "", rollNo: "", className: "" };

export default function StudentsPage({
  students,
  mentors,
  token,
  userRole,
  onUnauthorized,
  onDataChanged,
  onNotify,
}) {
  const isCoordinator = userRole === "coordinator";
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const mentorMap = useMemo(() => {
    const map = new Map();
    for (const mentor of mentors) {
      map.set(mentor._id, mentor.name);
    }
    return map;
  }, [mentors]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesClass =
        classFilter === "ALL" ||
        (classFilter === "LEGACY" ? !student.className : student.className === classFilter);
      if (!matchesClass) return false;

      if (!query) return true;
      const nameMatch = student.name.toLowerCase().includes(query);
      const rollMatch = (student.rollNo || "").toLowerCase().includes(query);
      return nameMatch || rollMatch;
    });
  }, [students, search, classFilter]);

  function openAddForm() {
    setEditingStudent(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(student) {
    setEditingStudent(student);
    setForm({
      name: student.name || "",
      rollNo: student.rollNo || "",
      className: student.className || "",
    });
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingStudent(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError("");

    if (!form.name.trim()) {
      setFormError("Student name is required.");
      return;
    }

    const payload = { name: form.name.trim() };
    if (form.rollNo.trim()) {
      payload.rollNo = form.rollNo.trim().toUpperCase();
    }
    if (form.className.trim()) {
      payload.className = form.className.trim();
    }

    setSaving(true);
    try {
      if (editingStudent) {
        await apiRequest(`/students/${editingStudent._id}`, {
          method: "PUT",
          body: payload,
          token,
          onUnauthorized,
        });
        await onDataChanged();
        onNotify("success", `Updated student "${payload.name}".`);
      } else {
        await apiRequest("/students", {
          method: "POST",
          body: payload,
          token,
          onUnauthorized,
        });
        await onDataChanged();
        onNotify("success", `Added student "${payload.name}".`);
      }
      closeForm();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/students/${deleteTarget._id}`, {
        method: "DELETE",
        token,
        onUnauthorized,
      });
      onNotify("success", `Deleted student "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await onDataChanged();
    } catch (err) {
      onNotify("error", err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h2>Student Management</h2>
          <p>
            {isCoordinator
              ? "Search, filter, add, edit, or delete student records."
              : "View, search, and filter student records."}
          </p>
        </div>
        {isCoordinator && (
          <button type="button" className="btn btn-primary" onClick={openAddForm}>
            + Add Student
          </button>
        )}
      </div>

      {isCoordinator && formOpen && (
        <div className="panel form-panel">
          <div className="panel-header">
            <h3>{editingStudent ? "Edit Student" : "Add New Student"}</h3>
            <button type="button" className="link-btn" onClick={closeForm} disabled={saving}>
              Close
            </button>
          </div>

          {formError && <div className="alert alert-error">{formError}</div>}

          <form onSubmit={handleSave} className="grid-form" noValidate>
            <div className="field">
              <label htmlFor="student-name">Student Name *</label>
              <input
                id="student-name"
                type="text"
                placeholder="e.g. Aarav Sharma"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                disabled={saving}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="student-roll">Roll Number (Optional)</label>
              <input
                id="student-roll"
                type="text"
                placeholder="e.g. 252U1R1234"
                value={form.rollNo}
                onChange={(e) => setForm((prev) => ({ ...prev, rollNo: e.target.value }))}
                disabled={saving}
              />
            </div>

            <div className="field">
              <label htmlFor="student-class">Class (Optional)</label>
              <select
                id="student-class"
                value={form.className}
                onChange={(e) => setForm((prev) => ({ ...prev, className: e.target.value }))}
                disabled={saving}
              >
                <option value="">-- Legacy / Unspecified --</option>
                {CLASS_NAMES.map((cls) => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : editingStudent ? "Update Student" : "Save Student"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="panel">
        <div className="toolbar">
          <div className="field toolbar-search">
            <label htmlFor="student-search" className="sr-only">Search students</label>
            <input
              id="student-search"
              type="search"
              placeholder="Search by student name or roll number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="field toolbar-filter">
            <label htmlFor="student-class-filter" className="sr-only">Filter by class</label>
            <select
              id="student-class-filter"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="ALL">All Classes ({students.length})</option>
              {CLASS_NAMES.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
              <option value="LEGACY">Legacy / No Class</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Roll Number</th>
                <th>Class</th>
                <th>Assigned Mentor</th>
                {isCoordinator && <th className="col-actions">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={isCoordinator ? 5 : 4} className="empty-cell">No students match the current filter.</td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const mentorKey = typeof student.mentor === "object" ? student.mentor?._id : student.mentor;
                  const mentorName = student.mentor
                    ? (typeof student.mentor === "object" && student.mentor?.name) ||
                      mentorMap.get(mentorKey) ||
                      "Assigned Mentor"
                    : null;
                  return (
                    <tr key={student._id}>
                      <td className="cell-strong">{student.name}</td>
                      <td>
                        {student.rollNo ? (
                          <code className="roll-code">{student.rollNo}</code>
                        ) : (
                          <span className="muted-tag">Legacy (N/A)</span>
                        )}
                      </td>
                      <td>
                        {student.className ? (
                          <span className="class-pill">{student.className}</span>
                        ) : (
                          <span className="muted-tag">Legacy (N/A)</span>
                        )}
                      </td>
                      <td>
                        {mentorName ? (
                          <span className="status-pill status-assigned">{mentorName}</span>
                        ) : (
                          <span className="status-pill status-unassigned">Unassigned</span>
                        )}
                      </td>
                      {isCoordinator && (
                        <td className="col-actions">
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-small btn-secondary"
                              onClick={() => openEditForm(student)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-small btn-danger"
                              onClick={() => setDeleteTarget(student)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Student"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ""
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}

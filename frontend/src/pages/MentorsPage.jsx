import { useMemo, useState } from "react";
import { apiRequest, MENTOR_CAPACITY } from "../api";
import ConfirmDialog from "../components/ConfirmDialog";

export default function MentorsPage({
  mentors,
  students,
  token,
  userRole,
  onUnauthorized,
  onDataChanged,
  onNotify,
}) {
  const isCoordinator = userRole === "coordinator";
  const [formOpen, setFormOpen] = useState(false);
  const [editingMentor, setEditingMentor] = useState(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [viewingMentorId, setViewingMentorId] = useState(null);

  const assignedByMentor = useMemo(() => {
    const map = new Map();
    for (const mentor of mentors) {
      map.set(mentor._id, []);
    }
    for (const student of students) {
      if (student.mentor && map.has(student.mentor)) {
        map.get(student.mentor).push(student);
      }
    }
    return map;
  }, [mentors, students]);

  const viewingMentor = useMemo(
    () => mentors.find((m) => m._id === viewingMentorId) || null,
    [mentors, viewingMentorId]
  );
  const viewingMentees = viewingMentor ? assignedByMentor.get(viewingMentor._id) || [] : [];

  function openAddForm() {
    setEditingMentor(null);
    setName("");
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(mentor) {
    setEditingMentor(mentor);
    setName(mentor.name || "");
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingMentor(null);
    setName("");
    setFormError("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Mentor name is required.");
      return;
    }

    setSaving(true);
    try {
      if (editingMentor) {
        await apiRequest(`/mentors/${editingMentor._id}`, {
          method: "PUT",
          body: { name: name.trim() },
          token,
          onUnauthorized,
        });
        await onDataChanged();
        onNotify("success", `Updated mentor "${name.trim()}".`);
      } else {
        await apiRequest("/mentors", {
          method: "POST",
          body: { name: name.trim() },
          token,
          onUnauthorized,
        });
        await onDataChanged();
        onNotify("success", `Added mentor "${name.trim()}".`);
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
      await apiRequest(`/mentors/${deleteTarget._id}`, {
        method: "DELETE",
        token,
        onUnauthorized,
      });
      onNotify("success", `Deleted mentor "${deleteTarget.name}".`);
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
          <h2>Mentor Management</h2>
          <p>
            {isCoordinator
              ? `View mentor capacity out of ${MENTOR_CAPACITY}, assigned mentees, and manage mentors.`
              : `View mentor capacity out of ${MENTOR_CAPACITY} and assigned mentees.`}
          </p>
        </div>
        {isCoordinator && (
          <button type="button" className="btn btn-primary" onClick={openAddForm}>
            + Add Mentor
          </button>
        )}
      </div>

      {isCoordinator && formOpen && (
        <div className="panel form-panel">
          <div className="panel-header">
            <h3>{editingMentor ? "Edit Mentor" : "Add New Mentor"}</h3>
            <button type="button" className="link-btn" onClick={closeForm} disabled={saving}>
              Close
            </button>
          </div>

          {formError && <div className="alert alert-error">{formError}</div>}

          <form onSubmit={handleSave} className="grid-form" noValidate>
            <div className="field">
              <label htmlFor="mentor-name">Mentor Name *</label>
              <input
                id="mentor-name"
                type="text"
                placeholder="e.g. Dr. Ramesh Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={saving}
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : editingMentor ? "Update Mentor" : "Save Mentor"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={saving}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="panel">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mentor Name</th>
                <th>Assigned Students</th>
                <th>Capacity (out of {MENTOR_CAPACITY})</th>
                <th>Remaining Places</th>
                {isCoordinator && <th className="col-actions">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {mentors.length === 0 ? (
                <tr>
                  <td colSpan={isCoordinator ? 5 : 4} className="empty-cell">No mentors found.</td>
                </tr>
              ) : (
                mentors.map((mentor) => {
                  const assigned = assignedByMentor.get(mentor._id) || [];
                  const used = assigned.length;
                  const remaining = Math.max(0, MENTOR_CAPACITY - used);
                  const pct = Math.min(100, Math.round((used / MENTOR_CAPACITY) * 100));

                  return (
                    <tr key={mentor._id}>
                      <td className="cell-strong">{mentor.name}</td>
                      <td>
                        <div className="mentees-cell">
                          <span className="muted-tag">
                            {used === 0 ? "None assigned" : `${used} assigned`}
                          </span>
                          <button
                            type="button"
                            className="btn btn-small btn-secondary"
                            onClick={() => setViewingMentorId(mentor._id)}
                          >
                            View Mentees
                          </button>
                        </div>
                      </td>
                      <td>
                        <div className="capacity-cell">
                          <div className="capacity-text">
                            <span>{used} / {MENTOR_CAPACITY}</span>
                          </div>
                          <div className="progress-track">
                            <div
                              className={`progress-fill ${used >= MENTOR_CAPACITY ? "progress-full" : ""}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${remaining === 0 ? "status-full" : "status-assigned"}`}>
                          {remaining} left
                        </span>
                      </td>
                      {isCoordinator && (
                        <td className="col-actions">
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-small btn-secondary"
                              onClick={() => openEditForm(mentor)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-small btn-danger"
                              onClick={() => setDeleteTarget(mentor)}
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
        title="Delete Mentor"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? Mentors with assigned students cannot be deleted.`
            : ""
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {viewingMentor && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="mentees-title">
          <div className="modal-card modal-card-wide">
            <div className="panel-header">
              <div>
                <h3 id="mentees-title" className="modal-title">{viewingMentor.name} — Assigned Mentees</h3>
                <p className="muted-note" style={{ marginBottom: 0 }}>
                  {viewingMentees.length} / {MENTOR_CAPACITY} assigned ({Math.max(0, MENTOR_CAPACITY - viewingMentees.length)} remaining)
                </p>
              </div>
              <button type="button" className="btn btn-small btn-secondary" onClick={() => setViewingMentorId(null)}>
                Close
              </button>
            </div>

            <div className="progress-track" style={{ marginBottom: "14px" }}>
              <div
                className={`progress-fill ${viewingMentees.length >= MENTOR_CAPACITY ? "progress-full" : ""}`}
                style={{ width: `${Math.min(100, Math.round((viewingMentees.length / MENTOR_CAPACITY) * 100))}%` }}
              />
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Roll Number</th>
                    <th>Class</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingMentees.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="empty-cell">No students are currently assigned to this mentor.</td>
                    </tr>
                  ) : (
                    viewingMentees.map((student) => (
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
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

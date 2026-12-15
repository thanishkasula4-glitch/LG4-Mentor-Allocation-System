import { CLASS_NAMES, MENTOR_CAPACITY } from "../api";

export default function DashboardPage({ students, mentors, loading, onRefresh }) {
  const totalStudents = students.length;
  const totalMentors = mentors.length;
  const allocatedStudents = students.filter((student) => Boolean(student.mentor)).length;
  const unallocatedStudents = totalStudents - allocatedStudents;
  const totalCapacity = totalMentors * MENTOR_CAPACITY;
  const availableCapacity = Math.max(0, totalCapacity - allocatedStudents);

  const legacyCount = students.filter((student) => !student.className).length;
  const classBreakdown = [
    ...CLASS_NAMES.map((className) => ({
      label: className,
      count: students.filter((student) => student.className === className).length,
    })),
    ...(legacyCount > 0 ? [{ label: "Legacy / No Class", count: legacyCount }] : []),
  ];

  const stats = [
    { label: "Total Students", value: totalStudents, tone: "navy" },
    { label: "Total Mentors", value: totalMentors, tone: "blue" },
    { label: "Allocated Students", value: allocatedStudents, tone: "teal" },
    { label: "Unallocated Students", value: unallocatedStudents, tone: "amber" },
    { label: "Total Mentor Capacity", value: totalCapacity, tone: "navy" },
    { label: "Available Capacity", value: availableCapacity, tone: "green" },
  ];

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h2>Portal Dashboard</h2>
          <p>Live statistics computed directly from MongoDB records.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onRefresh} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <article key={stat.label} className={`stat-card stat-${stat.tone}`}>
            <span className="stat-label">{stat.label}</span>
            <strong className="stat-value">{stat.value}</strong>
          </article>
        ))}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h3>Class-Wise Student Distribution</h3>
          <span className="badge">{totalStudents} total</span>
        </div>

        <div className="distribution-list">
          {classBreakdown.map((item) => {
            const percent = totalStudents > 0 ? Math.round((item.count / totalStudents) * 100) : 0;
            return (
              <div key={item.label} className="distribution-row">
                <div className="distribution-meta">
                  <span className="distribution-name">{item.label}</span>
                  <span className="distribution-count">
                    {item.count} student{item.count === 1 ? "" : "s"} ({percent}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

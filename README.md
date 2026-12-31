# LG4 – Brief 10: Mentor Allocation System

A Node.js, Express, and MongoDB Atlas REST API for managing college students, mentors, and coordinator-controlled mentor allocation.

> **Brief Availability Note:** The original external college brief document is not stored in this folder; final requirements were verified against the repository's existing `README.md` and `Mentor-Allocation.postman_collection.json`.

## Technologies Used

- **Runtime:** Node.js
- **Web Framework:** Express (`express`)
- **Database & ODM:** MongoDB Atlas with Mongoose (`mongoose`)
- **Authentication & Security:** `bcrypt` (password hashing with 10 salt rounds), `jsonwebtoken` (HS256 JWTs), `dotenv` (environment variables)

## Project Folder Structure

```text
Mentor-Allocation/
├── controllers/
│   ├── authController.js                    # Register, password hashing, login & JWT generation
│   ├── mentorController.js                  # Mentor CRUD and shared assignment guard functions
│   └── studentController.js                 # Student CRUD, validation & assignMentor allocation
├── middleware/
│   └── auth.js                              # authenticateToken & coordinatorOnly middleware
├── models/
│   ├── mentor.js                            # Mentor Mongoose model
│   ├── student.js                           # Student Mongoose model (name, optional rollNo/className, mentor)
│   └── user.js                              # User Mongoose model (email, password, role)
├── routes/
│   ├── auth.js                              # POST /register and POST /login route wiring
│   └── records.js                           # Student/Mentor route definitions & RBAC middleware
├── .env                                     # Local environment variables (ignored by Git)
├── .gitignore                               # Excludes .env and node_modules/
├── check-db.js                              # MongoDB Atlas connectivity ping script
├── create-coordinator.js                    # Local CLI script to seed a coordinator account
├── seed-students.js                         # Idempotent script to seed 40 fictional students
├── seed-mentors.js                          # Idempotent script to seed 5 fictional mentors
├── frontend/                                # React + Vite frontend portal (port 5173)
├── Mentor-Allocation.postman_collection.json# Exported Postman collection
├── package.json                             # Dependencies and npm scripts
├── README.md                                # Project documentation
└── server.js                                # Express app, centralized error handler, and startup
```

## Installation & Configuration

1. Open a terminal in `Mentor-Allocation/` and install dependencies:
   ```bash
   npm install
   ```
2. Create a local `.env` file (never commit `.env` to Git) using placeholders:
   ```env
   MONGODB_URL=mongodb+srv://<db_username>:<db_password>@<cluster-host>/?retryWrites=true&w=majority
   JWT_SECRET=<your-private-signing-secret>
   ```
   - The application connects to the `mentor_allocation` database.
   - Allow your current public IP address in MongoDB Atlas **Network Access → IP Access List**.
   - Note: `check-db.js`, `server.js`, `create-coordinator.js`, `seed-students.js`, and `seed-mentors.js` include a built-in `dns.setServers(["8.8.8.8", "1.1.1.1"])` fallback when Node's local `dns.getServers()` only detects loopback (`127.0.0.1` / `::1`).
3. Verify MongoDB connectivity:
   ```bash
   npm run check:db
   ```
4. Start the API server on port `3000`:
   ```bash
   npm start
   ```

## Creating the Permanent Coordinator Account

Public registration (`POST /register`) always creates a regular `user` account. To create a coordinator account securely:

1. Temporarily add your coordinator credentials to `.env`:
   ```env
   COORDINATOR_EMAIL=coordinator@example.com
   COORDINATOR_PASSWORD=<8-to-72-bytes-password>
   ```
2. Run the bootstrap script once:
   ```bash
   npm run create:coordinator
   ```
3. Immediately remove `COORDINATOR_EMAIL` and `COORDINATOR_PASSWORD` from `.env`.

## Database Seeding Commands

Both seed scripts are idempotent (re-running them skips existing records and avoids duplicates):

- **Seed 40 fictional students** (10 each in `CSE GEN`, `CSE MIML`, `Normal CSE`, `CSE COMTOM` with unique `252U1Rxxxx` roll numbers and `mentor: null`):
  ```bash
  npm run seed:students
  ```
- **Seed 5 fictional mentors** (`Dr. Ramesh Kumar`, `Prof. Lakshmi Devi`, `Dr. Srinivas Reddy`, `Prof. Priya Sharma`, `Dr. Suresh Varma`):
  ```bash
  npm run seed:mentors
  ```

## Mongoose Data Models

- **User (`models/user.js`)**:
  - `email`: `String`, required, unique (normalized lowercase on register/login)
  - `password`: `String`, required (`bcrypt` hash)
  - `role`: `String`, `enum: ["user", "coordinator"]`, default `"user"`
- **Mentor (`models/mentor.js`)**:
  - `name`: `String`, required, trimmed
- **Student (`models/student.js`)**:
  - `name`: `String`, required, trimmed
  - `rollNo`: `String`, optional, trimmed, uppercase, `unique: true`, `sparse: true`, pattern `/^252U1R\d{4}$/`
  - `className`: `String`, optional, trimmed, `enum: ["CSE GEN", "CSE MIML", "Normal CSE", "CSE COMTOM"]`
  - `mentor`: `ObjectId`, `ref: "Mentor"`, default `null`

## Registration, Login & Authorization Workflow

1. **Register (`POST /register`)**: Validates `email` and `password` (8 characters minimum, 72 UTF-8 bytes maximum), hashes password with `bcrypt.hash(password, 10)`, and creates a `User` with `role: "user"`.
2. **Login (`POST /login`)**: Validates input, looks up `email.toLowerCase()`, verifies password with `bcrypt.compare()`, and returns `{ "jwtToken": "<token>" }` signed with `HS256` (`expiresIn: "1h"`, payload `{ userId, role }`).
3. **Authentication (`authenticateToken`)**: All `/students*` and `/mentors*` routes require `Authorization: Bearer <jwtToken>`. Missing, malformed, invalid, or expired tokens return `401`.
4. **Coordinator Authorization (`coordinatorOnly`)**: All `POST`, `PUT`, and `DELETE` routes on `/students*` and `/mentors*`—including `PUT /students/:id/mentor`—require `role === "coordinator"`. Regular users receive HTTP `403` with `{ "message": "Coordinator access required" }`.

## User and Coordinator Permission Matrix

| Capability / Endpoint Group | Regular User (`role: "user"`) | Coordinator (`role: "coordinator"`) |
| :--- | :--- | :--- |
| `POST /register`, `POST /login` | Allowed (Public) | Allowed (Public) |
| `GET /students`, `GET /students/:id` | Allowed (`200`, Authenticated JWT) | Allowed (`200`, Authenticated JWT) |
| `GET /mentors`, `GET /mentors/:id` | Allowed (`200`, Authenticated JWT) | Allowed (`200`, Authenticated JWT) |
| `POST /students`, `PUT /students/:id`, `DELETE /students/:id` | Denied (`403 Coordinator access required`) | Allowed (`201` / `200` / `204`) |
| `POST /mentors`, `PUT /mentors/:id`, `DELETE /mentors/:id` | Denied (`403 Coordinator access required`) | Allowed (`201` / `200` / `204`; `409` if assigned) |
| `PUT /students/:id/mentor` | Denied (`403 Coordinator access required`) | Allowed (`200`; `409` on limit/conflict) |
| Frontend: Dashboard, Search/Filter, View Mentees | Allowed (Read-Only) | Allowed |
| Frontend: Add/Edit/Delete Controls & Mentor Allocation | Hidden / Restricted | Visible & Enabled |

## API Endpoints

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | Register a regular user (`201`) |
| `POST` | `/login` | Public | Authenticate and receive `jwtToken` (`200`) |
| `GET` | `/students` | Authenticated JWT | List all students (`200`) |
| `POST` | `/students` | Coordinator JWT | Create student (`name`, optional `rollNo`, `className`) (`201`) |
| `GET` | `/students/:id` | Authenticated JWT | Get one student by ID (`200`) |
| `PUT` | `/students/:id` | Coordinator JWT | Update student `name` / optional `rollNo`, `className` (`200`) |
| `DELETE` | `/students/:id` | Coordinator JWT | Delete student by ID (`204`) |
| `GET` | `/mentors` | Authenticated JWT | List all mentors (`200`) |
| `POST` | `/mentors` | Coordinator JWT | Create mentor (`name`) (`201`) |
| `GET` | `/mentors/:id` | Authenticated JWT | Get one mentor by ID (`200`) |
| `PUT` | `/mentors/:id` | Coordinator JWT | Update mentor `name` (`200`) |
| `DELETE` | `/mentors/:id` | Coordinator JWT | Delete unassigned mentor (`204`; `409` if assigned) |
| `PUT` | `/students/:id/mentor` | Coordinator JWT | Assign mentor (`{ "mentorId": "<id>" }`) (`200`) |

## Three Mandatory Mentor Allocation Rules

1. **Coordinator-Only Assignment:** Only authenticated coordinators (`role === "coordinator"`) may call `PUT /students/:id/mentor`. Ordinary `POST /students` and `PUT /students/:id` requests ignore any `mentor` field.
2. **One Mentor per Student:** A student whose `mentor` is already set cannot be assigned again (same or different mentor); the API returns `409` and preserves the original mentor.
3. **Maximum Eight Mentees per Mentor:** Each mentor can have at most `8` assigned students (`MENTOR_CAPACITY = 8`). Attempting a 9th assignment returns `409` and leaves the student unassigned (`mentor: null`). Assigned mentors also cannot be deleted (`409`).

## HTTP Status Codes

- `200 OK`: Successful read, update, login, or mentor assignment
- `201 Created`: Successful registration, student creation, or mentor creation
- `204 No Content`: Successful student or mentor deletion
- `400 Bad Request`: Missing/invalid input, invalid `rollNo`/`className`, invalid MongoDB ObjectId, or malformed JSON
- `401 Unauthorized`: Invalid login credentials, or missing/malformed/invalid/expired Bearer JWT
- `403 Forbidden`: Regular user attempting coordinator-only write or allocation operations (`{ "message": "Coordinator access required" }`)
- `404 Not Found`: Unknown route or nonexistent student/mentor ID
- `409 Conflict`: Duplicate email, duplicate `rollNo`, student already has a mentor, mentor at 8-mentee capacity, overlapping assignment/deletion in progress, or deleting an assigned mentor
- `500 Internal Server Error`: Unexpected server error (safe generic message, no stack trace leaked)

## Postman Testing Instructions

1. Start the API server (`npm start`) and verify `Mentor Allocation API running on port 3000`.
2. Open Postman and import `Mentor-Allocation.postman_collection.json`.
3. Create a local Postman environment with `coordinatorEmail` and `coordinatorPassword` matching a coordinator created via `npm run create:coordinator` (never embed real passwords or tokens in the exported collection).
4. Collection variables used automatically during the run: `baseUrl` (`http://localhost:3000`), `userToken`, `coordinatorToken`, `studentId`, `mentorId`, and `testRollNo`.
5. Run the collection requests in order using Postman's **Collection Runner**:
   - Registers and logs in a temporary regular user, checks invalid login (`401`) and invalid JWT (`401`).
   - Logs in as coordinator, tests mentor CRUD (`201`, `200`, `200`, `200`) and student CRUD (`201`, `200`, `200`, `200`), plus `rollNo` / `className` creation (`201`), duplicate `rollNo` (`409`), and invalid `className` (`400`).
   - Tests coordinator-only access (`401`, `403`), invalid mentor ID (`400`), 8-mentee capacity (`200` × 8), one-mentor limit (`409`), 9th-mentee rejection (`409`), and assigned-mentor deletion protection (`409`).
   - Cleans up all test students and the test mentor (`204`).

## Verified Test Results & Limitations

- **Current Database State:** `45` students (`5` original demo records + `40` seeded across 4 classes, all `mentor: null`) and `8` mentors (`3` original demo records + `5` newly seeded mentors; total system capacity `64`).
- **Postman Collection Regression:** Executed all `50` requests in `Mentor-Allocation.postman_collection.json` against the live backend with `61/61` assertions passing (`0` failures).
- **API & Browser RBAC Verification:**
  - Direct API checks confirmed regular user `GET` reads return `200`, while regular user `POST`, `PUT`, and `DELETE` requests on `/students*` and `/mentors*` as well as `PUT /students/:id/mentor` return `403` (`"Coordinator access required"`). Coordinator CRUD and allocation succeeded (`201`/`200`/`204`).
  - Interactive Chrome verification on `http://localhost:5173/` confirmed regular users see read-only Student/Mentor views (search, filter, and **View Mentees** enabled; `+ Add Student`, `+ Add Mentor`, `Edit`, `Delete`, `Actions` columns, and `Mentor Allocation` hidden), while coordinators see all CRUD and allocation controls.
  - Vite production build (`npm run build`) passed (`37` modules transformed) and `34` non-`.env` project files passed secret scanning with `0` leaks.
- **Verified Core Behaviors:** MongoDB ping (`check-db.js`), registration (`201`/`409`/`400`), login & HS256 JWT verification (`200`/`401`), Student/Mentor CRUD & `rollNo`/`className` validation, 1-mentor-per-student and 8-mentee capacity rules (`200`/`409`), simultaneous 7→8 assignment concurrency guard (`200` + `409`), assigned mentor deletion block (`409`), and centralized `400`/`404`/`409`/`500` error handling without leaking secrets or stack traces.
- **Single-Process Limitation:** This project runs as one Node.js server process. The shared in-memory `assignmentInProgress` guard (`isAssignmentBusy` / `setAssignmentBusy` in `controllers/mentorController.js`, shared with `assignMentor` in `controllers/studentController.js`) prevents overlapping assignment and mentor-deletion requests within that single process, not across multiple separate server processes.

## Team Responsibilities & Code Locations (Assigned)

- **A. Naga Manikanta** *(Server setup, MongoDB connection, user model, registration, and password hashing)*: `server.js` (`startServer`, `configureDnsForAtlas`), `check-db.js`, `create-coordinator.js`, `models/user.js`, `controllers/authController.js` (`registerUser`, `isValidCredentials`), and `routes/auth.js`.
- **Kai** *(Login and JWT token generation)*: `controllers/authController.js` (`loginUser`, `isValidCredentials`) and `routes/auth.js`.
- **K. V. Chethan** *(Authentication middleware and coordinator-only authorization)*: `middleware/auth.js` (`authenticateToken`, `coordinatorOnly`) and middleware placement in `routes/records.js`.
- **K. Prem Sai** *(Student and mentor CRUD and one-mentor-per-student rule)*: `models/student.js`, `models/mentor.js`, `controllers/studentController.js` (`getAllStudents`, `createStudent`, `getStudentById`, `updateStudent`, `deleteStudent`, `assignMentor`), `controllers/mentorController.js` (`getAllMentors`, `createMentor`, `getMentorById`, `updateMentor`, `deleteMentor`), and `routes/records.js`.
- **D. Sriketh** *(Validation, error handling, Postman testing, README, and maximum-eight-mentees rule)*: `server.js` (404 handler & centralized error-handling middleware), `routes/records.js` (`validateRecordId`), `controllers/studentController.js` (`validateStudentData`, `MENTOR_CAPACITY = 8` check), `controllers/mentorController.js` (`validateMentorName`, `isAssignmentBusy`, `setAssignmentBusy`), `Mentor-Allocation.postman_collection.json`, and `README.md`.

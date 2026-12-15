const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

const router = express.Router();

function validCredentials(email, password) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    && typeof password === "string" && password.length >= 8
    && Buffer.byteLength(password, "utf8") <= 72;
}

router.post("/register", async (request, response) => {
  const { email, password } = request.body || {};
  if (!validCredentials(email, password)) {
    return response.status(400).json({ message: "Enter a valid email and password (8 characters minimum, 72 bytes maximum)" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ email: email.toLowerCase(), password: passwordHash, role: "user" });
  response.status(201).json({ message: "User registered" });
});

router.post("/login", async (request, response) => {
  const { email, password } = request.body || {};
  if (!validCredentials(email, password)) {
    return response.status(400).json({ message: "Enter a valid email and password" });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return response.status(401).json({ message: "Invalid email or password" });
  }

  const jwtToken = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
  response.json({ jwtToken });
});

module.exports = router;

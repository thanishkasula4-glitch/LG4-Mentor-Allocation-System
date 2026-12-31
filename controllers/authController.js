const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Checks email format and password length constraints.
const isValidCredentials = (email, password) => {
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email)) {
    return false;
  }

  if (typeof password !== "string" || password.length < 8) {
    return false;
  }

  // Project-specific safeguard: bcrypt ignores characters after 72 UTF-8 bytes.
  if (Buffer.byteLength(password, "utf8") > 72) {
    return false;
  }

  return true;
};

// Registers a new regular user account.
const registerUser = async (req, res, next) => {
  try {
    if (!req.body) {
      return res.status(400).json({
        message: "Enter a valid email and password (8 characters minimum, 72 bytes maximum)",
      });
    }

    const { email, password } = req.body;

    if (!isValidCredentials(email, password)) {
      return res.status(400).json({
        message: "Enter a valid email and password (8 characters minimum, 72 bytes maximum)",
      });
    }

    const normalizedEmail = email.toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "This email is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Public registration always creates a regular "user" account.
    await User.create({
      email: normalizedEmail,
      password: hashedPassword,
      role: "user",
    });

    res.status(201).json({
      message: "User registered",
    });
  } catch (error) {
    next(error);
  }
};

// Logs in a user and returns a JWT token.
const loginUser = async (req, res, next) => {
  try {
    if (!req.body) {
      return res.status(400).json({
        message: "Enter a valid email and password",
      });
    }

    const { email, password } = req.body;

    if (!isValidCredentials(email, password)) {
      return res.status(400).json({
        message: "Enter a valid email and password",
      });
    }

    const normalizedEmail = email.toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (isPasswordValid === false) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const payload = {
      userId: user.id,
      role: user.role,
    };

    const jwtToken = jwt.sign(
      payload,
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({ jwtToken });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerUser, loginUser };

const jwt = require("jsonwebtoken");

// Checks the Authorization header for a valid Bearer JWT token.
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(401).json({
      message: "Bearer token required",
    });
  }

  const parts = authHeader.split(" ");
  if (parts.length !== 2) {
    return res.status(401).json({
      message: "Bearer token required",
    });
  }

  const scheme = parts[0];
  const jwtToken = parts[1];

  if (scheme !== "Bearer" || !jwtToken) {
    return res.status(401).json({
      message: "Bearer token required",
    });
  }

  try {
    // Project-specific safeguard: pin HS256 to reject unexpected signing algorithms.
    const payload = jwt.verify(jwtToken, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

// Allows only coordinator users to continue.
const coordinatorOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "coordinator") {
    return res.status(403).json({
      message: "Coordinator access required",
    });
  }

  next();
};

module.exports = { authenticateToken, coordinatorOnly };

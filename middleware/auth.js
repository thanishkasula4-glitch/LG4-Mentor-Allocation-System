const jwt = require("jsonwebtoken");

function authenticateToken(request, response, next) {
  const [scheme, token, extra] = (request.get("Authorization") || "").split(" ");
  if (scheme !== "Bearer" || !token || extra !== undefined) {
    return response.status(401).json({ message: "Bearer token required" });
  }

  try {
    request.user = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return response.status(401).json({ message: "Invalid or expired token" });
  }
  next();
}

function coordinatorOnly(request, response, next) {
  if (request.user.role !== "coordinator") {
    return response.status(403).json({ message: "Coordinator access required" });
  }
  next();
}

module.exports = { authenticateToken, coordinatorOnly };

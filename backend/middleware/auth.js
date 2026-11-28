const jwt = require("jsonwebtoken");

// Protects a route. The React app sends:  Authorization: Bearer <token>
function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Please log in first" });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    req.user = { id: payload.id };
    next();
  } catch {
    // Wrong, changed or expired token
    return res.status(401).json({ error: "Your session has expired. Please log in again" });
  }
}

module.exports = requireAuth;
import jwt from "jsonwebtoken";
import User from "../models/User.js";

export function createAuthMiddleware(jwtSecret) {
  return async function requireAuth(request, response, next) {
    const token = request.cookies?.parkease_token;
    if (!token) return response.status(401).json({ error: "Please sign in to continue." });
    if (!jwtSecret) return response.status(503).json({ error: "Authentication is not configured on this server." });

    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = await User.findById(payload.sub).select("name email role");
      if (!user) return response.status(401).json({ error: "This account is no longer available. Please sign in again." });
      request.user = user;
      return next();
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        return response.status(401).json({ error: "Your session has expired. Please sign in again." });
      }
      return next(error);
    }
  };
}

export function requireRoles(...roles) {
  return function roleGuard(request, response, next) {
    if (!request.user || !roles.includes(request.user.role)) {
      return response.status(403).json({ error: "You do not have permission to perform this action." });
    }
    return next();
  };
}

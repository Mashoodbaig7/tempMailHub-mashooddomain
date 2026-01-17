import jwt from 'jsonwebtoken';

const tokenVerification = (req, res, next) => {
  try {
    // Try to get token from multiple sources
    // 1. Authorization header (Bearer token)
    let token = null;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    // 2. Signed cookies (fallback)
    if (!token && req.signedCookies && req.signedCookies.token) {
      token = req.signedCookies.token;
    }
    
    // 3. Regular cookies (second fallback)
    if (!token && req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    console.log(`tokenVerification=> ${token ? 'Token found' : 'No token'}`);

    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded) {
      req.user = { userId: decoded.id, email: decoded.email };
      return next();
    } else {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      res.clearCookie('token');
      return res.status(401).json({ message: "Token expired" });
    }
    return res
      .status(401)
      .json({ message: "Token verification failed", error: error.message });
  }
};

// Named export for new routes
export const verifyToken = tokenVerification;

// Default export for backward compatibility
export default tokenVerification;
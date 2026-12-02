const jwt = require('jsonwebtoken');
const User = require('../models/User');

const normalizeRole = (role) => {
  const value = String(role || '').trim().toLowerCase();
  if (!value) return 'candidate';
  if (value === 'recruiter') return 'interviewer';
  return value;
};

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type && decoded.type !== 'access') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token type',
      });
    }

    const user = await User.findById(decoded.id).select('-password -refreshToken -resetPasswordToken -verificationToken');
    if (!user || !user.isActive || user.isBlocked) {
      return res.status(401).json({
        success: false,
        message: 'User is no longer active',
      });
    }

    req.userId = user._id.toString();
    req.userRole = normalizeRole(user.role);
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

const roleMiddleware = (...roles) => (req, res, next) => {
  const allowed = new Set(
    roles
      .flatMap((role) => (Array.isArray(role) ? role : [role]))
      .map((role) => normalizeRole(role))
  );

  if (!req.userRole || !allowed.has(normalizeRole(req.userRole))) {
    return res.status(403).json({
      success: false,
      message: 'Access denied for your role',
    });
  }

  next();
};

const requireRoles = (...roles) => roleMiddleware(...roles);

const errorMiddleware = (err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};

module.exports = { authMiddleware, roleMiddleware, requireRoles, errorMiddleware };

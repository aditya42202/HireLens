const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
      })),
    });
  }
  next();
};

const validateSignup = [
  body('firstName').trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
  body('lastName').trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  handleValidationErrors,
];

const validateLogin = [
  body('email').isEmail().withMessage('A valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

const validateProfileUpdate = [
  body('firstName').optional().trim().isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
  body('lastName').optional().trim().isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
  body('email').optional().isEmail().withMessage('A valid email is required'),
  body('github').optional({ checkFalsy: true }).isURL({ require_protocol: true, protocols: ['http', 'https'] }).withMessage('GitHub must be a valid URL'),
  body('linkedin').optional({ checkFalsy: true }).isURL({ require_protocol: true, protocols: ['http', 'https'] }).withMessage('LinkedIn must be a valid URL'),
  body('portfolio').optional({ checkFalsy: true }).isURL({ require_protocol: true, protocols: ['http', 'https'] }).withMessage('Portfolio must be a valid URL'),
  handleValidationErrors,
];

const validateForgotPassword = [
  body('email').isEmail().withMessage('A valid email is required'),
  handleValidationErrors,
];

const validatePasswordReset = [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  handleValidationErrors,
];

const validateInterviewCreate = [
  body('title').trim().isLength({ min: 3 }).withMessage('Interview title is required'),
  body('company').trim().isLength({ min: 2 }).withMessage('Company is required'),
  body('position').trim().isLength({ min: 2 }).withMessage('Position is required'),
  body('scheduledDate').isISO8601().withMessage('A valid schedule date is required'),
  body('duration').optional().isInt({ min: 15, max: 480 }).withMessage('Duration must be 15 to 480 minutes'),
  handleValidationErrors,
];

const validateSubmission = [
  body('interviewId').notEmpty().withMessage('Interview ID is required'),
  body('questionId').notEmpty().withMessage('Question ID is required'),
  body('language').optional().isString().withMessage('Language should be a string'),
  body('code').notEmpty().withMessage('Code is required'),
  handleValidationErrors,
];

const validateQuizCreate = [
  body('title').trim().isLength({ min: 3 }).withMessage('Quiz title is required'),
  body('difficulty').optional().isIn(['easy', 'medium', 'hard']).withMessage('Difficulty must be easy, medium, or hard'),
  body('questions').optional().isArray().withMessage('Questions must be an array'),
  handleValidationErrors,
];

const validateFeedback = [
  body('rating').optional().isObject().withMessage('Rating must be an object'),
  body('overall').optional().isFloat({ min: 0, max: 5 }).withMessage('Overall score must be between 0 and 5'),
  handleValidationErrors,
];

module.exports = {
  validateSignup,
  validateLogin,
  validateForgotPassword,
  validateProfileUpdate,
  validatePasswordReset,
  validateInterviewCreate,
  validateSubmission,
  validateQuizCreate,
  validateFeedback,
  handleValidationErrors,
};

const router = require('express').Router();
const { body } = require('express-validator');
const { register, login, forgotPassword, resetPassword, getMe, changePassword } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.post('/register',
  [
    body('full_name').trim().isLength({ min: 2, max: 255 }).withMessage('Full name must be 2–255 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  register
);

router.post('/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
    body('password').notEmpty().withMessage('Password required.'),
  ],
  validate,
  login
);

router.post('/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email required.')],
  validate,
  forgotPassword
);

router.post('/reset-password',
  [
    body('token').notEmpty().withMessage('Token required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  ],
  validate,
  resetPassword
);

router.get('/me', authenticate, getMe);

router.put('/change-password',
  authenticate,
  [
    body('current_password').notEmpty().withMessage('Current password required.'),
    body('new_password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
  ],
  validate,
  changePassword
);

module.exports = router;

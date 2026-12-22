const router = require('express').Router();
const { body } = require('express-validator');
const { getSettings, updateProfile, updateNotificationSettings } = require('../controllers/settingsController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', getSettings);

router.put('/profile',
  [
    body('full_name').optional().trim().isLength({ min: 2, max: 255 }),
    body('theme').optional().isIn(['light', 'dark']),
    body('preferred_study_hours').optional().isInt({ min: 1, max: 24 }),
  ],
  validate,
  updateProfile
);

router.put('/notifications',
  [
    body('reminder_minutes_before').optional().isInt({ min: 5, max: 120 }),
    body('weekly_study_target_hours').optional().isFloat({ min: 0, max: 168 }),
  ],
  validate,
  updateNotificationSettings
);

module.exports = router;

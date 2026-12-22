const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/studyGoalController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', ctrl.getGoals);
router.get('/:id', ctrl.getGoal);

router.post('/',
  [
    body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Title required.'),
    body('start_date').isISO8601().toDate().withMessage('Valid start_date required.'),
    body('end_date').isISO8601().toDate().withMessage('Valid end_date required.'),
    body('target_hours').optional().isFloat({ min: 0 }),
    body('target_sessions').optional().isInt({ min: 0 }),
  ],
  validate,
  ctrl.createGoal
);

router.put('/:id',
  [
    body('status').optional().isIn(['active', 'completed', 'paused', 'abandoned']),
    body('progress_percentage').optional().isFloat({ min: 0, max: 100 }),
  ],
  validate,
  ctrl.updateGoal
);

router.delete('/:id', ctrl.deleteGoal);

module.exports = router;

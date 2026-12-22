const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/studySessionController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', ctrl.getSessions);
router.get('/:id', ctrl.getSession);

router.post('/',
  [
    body('subject_id').isUUID().withMessage('Valid subject_id required.'),
    body('study_date').isISO8601().toDate().withMessage('Valid study_date required.'),
    body('start_time').matches(/^\d{2}:\d{2}$/).withMessage('start_time must be HH:MM.'),
    body('end_time').matches(/^\d{2}:\d{2}$/).withMessage('end_time must be HH:MM.'),
    body('topic').trim().isLength({ min: 1, max: 500 }).withMessage('Topic required.'),
  ],
  validate,
  ctrl.createSession
);

router.put('/:id',
  [
    body('study_date').optional().isISO8601().toDate(),
    body('start_time').optional().matches(/^\d{2}:\d{2}$/),
    body('end_time').optional().matches(/^\d{2}:\d{2}$/),
    body('status').optional().isIn(['scheduled', 'in_progress', 'completed', 'missed', 'rescheduled']),
  ],
  validate,
  ctrl.updateSession
);

router.patch('/:id/status',
  [body('status').isIn(['scheduled', 'in_progress', 'completed', 'missed', 'rescheduled']).withMessage('Invalid status.')],
  validate,
  ctrl.updateStatus
);

router.delete('/:id', ctrl.deleteSession);

module.exports = router;

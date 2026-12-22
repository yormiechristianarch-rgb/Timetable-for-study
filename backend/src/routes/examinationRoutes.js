const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/examinationController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', ctrl.getExaminations);
router.get('/:id', ctrl.getExamination);

router.post('/',
  [
    body('subject_id').isUUID().withMessage('Valid subject_id required.'),
    body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Title required.'),
    body('exam_date').isISO8601().toDate().withMessage('Valid exam_date required.'),
    body('preparation_status').optional().isIn(['not_started', 'in_progress', 'ready', 'completed']),
  ],
  validate,
  ctrl.createExamination
);

router.put('/:id',
  [
    body('exam_date').optional().isISO8601().toDate(),
    body('preparation_status').optional().isIn(['not_started', 'in_progress', 'ready', 'completed']),
  ],
  validate,
  ctrl.updateExamination
);

router.delete('/:id', ctrl.deleteExamination);

module.exports = router;

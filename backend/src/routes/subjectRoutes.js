const router = require('express').Router();
const { body } = require('express-validator');
const { getSubjects, getSubject, createSubject, updateSubject, deleteSubject } = require('../controllers/subjectController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

router.use(authenticate);

router.get('/', getSubjects);
router.get('/:id', getSubject);

router.post('/',
  [
    body('name').trim().isLength({ min: 1, max: 255 }).withMessage('Subject name required.'),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid color hex.'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Priority must be low, medium, or high.'),
    body('weekly_hours_target').optional().isFloat({ min: 0, max: 168 }).withMessage('Invalid weekly hours.'),
  ],
  validate,
  createSubject
);

router.put('/:id',
  [
    body('name').optional().trim().isLength({ min: 1, max: 255 }),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/),
    body('priority').optional().isIn(['low', 'medium', 'high']),
    body('weekly_hours_target').optional().isFloat({ min: 0, max: 168 }),
  ],
  validate,
  updateSubject
);

router.delete('/:id', deleteSubject);

module.exports = router;

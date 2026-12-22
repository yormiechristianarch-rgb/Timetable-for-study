const router = require('express').Router();
const { getSummary, getWeekly, getMonthly } = require('../controllers/progressController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/summary', getSummary);
router.get('/weekly', getWeekly);
router.get('/monthly', getMonthly);

module.exports = router;

const express = require('express');
const eventController = require('../controllers/event.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', eventController.listEvents);
router.get('/mine', eventController.listMyEvents);
router.get('/:id', eventController.getEventById);
router.post('/:id/register', eventController.registerForEvent);
router.delete('/:id/register', eventController.cancelRegistration);

module.exports = router;

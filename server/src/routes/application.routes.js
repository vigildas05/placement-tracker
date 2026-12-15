const express = require('express');
const {
  listApplications,
  getStats,
  createApplication,
  getApplication,
  updateApplication,
  updateStatus,
  deleteApplication,
} = require('../controllers/application.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  idParam,
  listRules,
  createRules,
  updateRules,
  statusRules,
} = require('../validators/application.validators');

const router = express.Router();

router.use(protect);

router.route('/').get(listRules, validate, listApplications).post(createRules, validate, createApplication);

// Must be registered before '/:id' so "stats" is not treated as an id.
router.get('/stats', getStats);

router
  .route('/:id')
  .get(idParam, validate, getApplication)
  .put(updateRules, validate, updateApplication)
  .delete(idParam, validate, deleteApplication);

router.patch('/:id/status', statusRules, validate, updateStatus);

module.exports = router;

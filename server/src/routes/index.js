const express = require('express');
const authRoutes = require('./auth.routes');
const applicationRoutes = require('./application.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);

module.exports = router;

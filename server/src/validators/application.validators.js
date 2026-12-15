const { body, param, query } = require('express-validator');
const { STATUSES } = require('../constants/statuses');

const SORT_OPTIONS = ['newest', 'deadline'];
const statusMessage = `Status must be one of: ${STATUSES.join(', ')}`;

// Optional fields accept '' / null so a form can clear them.
const optional = { values: 'falsy' };

const idParam = [param('id').isMongoId().withMessage('Invalid id')];

const applicationBody = [
  body('company')
    .trim()
    .notEmpty()
    .withMessage('Company is required')
    .isLength({ max: 100 })
    .withMessage('Company must be at most 100 characters'),
  body('role')
    .trim()
    .notEmpty()
    .withMessage('Role is required')
    .isLength({ max: 100 })
    .withMessage('Role must be at most 100 characters'),
  body('jobLink')
    .optional(optional)
    .trim()
    .isURL({ require_protocol: true, protocols: ['http', 'https'] })
    .withMessage('Job link must be a valid http(s) URL'),
  body('location')
    .optional(optional)
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location must be at most 100 characters'),
  body('stipend')
    .optional({ values: 'null' })
    .custom((value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0))
    .withMessage('Stipend must be a non-negative number'),
  body('status').optional().isIn(STATUSES).withMessage(statusMessage),
  body('deadline')
    .optional(optional)
    .isISO8601()
    .withMessage('Deadline must be a valid date')
    .toDate(),
  body('notes')
    .optional(optional)
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Notes must be at most 1000 characters'),
];

const listRules = [
  query('status').optional().isIn(STATUSES).withMessage(statusMessage),
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search must be at most 100 characters'),
  query('sort')
    .optional()
    .isIn(SORT_OPTIONS)
    .withMessage(`Sort must be one of: ${SORT_OPTIONS.join(', ')}`),
];

const createRules = applicationBody;
const updateRules = [...idParam, ...applicationBody];
const statusRules = [
  ...idParam,
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .bail()
    .isIn(STATUSES)
    .withMessage(statusMessage),
];

module.exports = { idParam, listRules, createRules, updateRules, statusRules };

const express = require('express');
const {
  listActiveCategories,
  listAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('./categoryController');
const { protect, authorizeRoles } = require('../../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', listActiveCategories);
router.get('/all', authorizeRoles('admin'), listAllCategories);
router.post('/', authorizeRoles('admin'), createCategory);
router.patch('/:id', authorizeRoles('admin'), updateCategory);
router.delete('/:id', authorizeRoles('admin'), deleteCategory);

module.exports = router;

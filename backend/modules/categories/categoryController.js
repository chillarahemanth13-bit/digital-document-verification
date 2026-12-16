const { Category, ensureDefaultCategories } = require('../../models/Category');

function toSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function listActiveCategories(_req, res, next) {
  try {
    await ensureDefaultCategories();
    const categories = await Category.find({ isActive: true }).sort({ isDefault: -1, name: 1 });
    return res.status(200).json({ categories });
  } catch (err) {
    return next(err);
  }
}

async function listAllCategories(_req, res, next) {
  try {
    await ensureDefaultCategories();
    const categories = await Category.find().sort({ isDefault: -1, name: 1 });
    return res.status(200).json({ categories });
  } catch (err) {
    return next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      res.status(400);
      return next(new Error('Category name is required.'));
    }

    const cleanName = name.trim();
    const slug = toSlug(cleanName);
    const existing = await Category.findOne({ $or: [{ name: cleanName }, { slug }] });
    if (existing) {
      res.status(409);
      return next(new Error('A category with this name already exists.'));
    }

    const category = await Category.create({
      name: cleanName,
      slug,
      description: description ? String(description).trim() : '',
      isDefault: false,
      isActive: true,
    });

    return res.status(201).json({ category });
  } catch (err) {
    return next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { name, description, isActive } = req.body;
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      return next(new Error('Category not found.'));
    }

    if (name !== undefined && name.trim()) {
      category.name = name.trim();
      category.slug = toSlug(name.trim());
    }
    if (description !== undefined) {
      category.description = String(description).trim();
    }
    if (typeof isActive === 'boolean') {
      category.isActive = isActive;
    }

    await category.save();
    return res.status(200).json({ category });
  } catch (err) {
    return next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      return next(new Error('Category not found.'));
    }

    if (category.isDefault) {
      res.status(400);
      return next(new Error('Default categories cannot be deleted; disable them instead.'));
    }

    await category.deleteOne();
    return res.status(200).json({ message: 'Category deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listActiveCategories,
  listAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

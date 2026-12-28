const mongoose = require('mongoose');

const DEFAULT_CATEGORIES = [
  {
    name: 'Identity Proof',
    slug: 'identity-proof',
    description: 'Government IDs, passports, driver licenses, and national identity cards.',
    isDefault: true,
    isActive: true,
  },
  {
    name: 'Educational Certificates',
    slug: 'educational-certificates',
    description: 'Degree certificates, academic transcripts, and course completion records.',
    isDefault: true,
    isActive: true,
  },
  {
    name: 'Employment Records',
    slug: 'employment-records',
    description: 'Experience letters, offer letters, and employment verification records.',
    isDefault: true,
    isActive: true,
  },
  {
    name: 'Application Forms',
    slug: 'application-forms',
    description: 'Signed application forms, declarations, and supporting submission packets.',
    isDefault: true,
    isActive: true,
  },
  {
    name: 'Other',
    slug: 'other',
    description: 'General or uncategorized supporting documents.',
    isDefault: true,
    isActive: true,
  },
];

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      maxlength: [80, 'Category name cannot exceed 80 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Category = mongoose.model('Category', categorySchema);

async function ensureDefaultCategories() {
  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne({ slug: cat.slug }, { $setOnInsert: cat }, { upsert: true });
  }
}

module.exports = { Category, DEFAULT_CATEGORIES, ensureDefaultCategories };

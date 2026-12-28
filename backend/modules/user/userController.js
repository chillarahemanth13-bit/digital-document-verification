const { Document } = require('../../models/Document');

async function getUserDashboard(req, res, next) {
  try {
    const [statusAgg, categoryAgg, recentDocuments] = await Promise.all([
      Document.aggregate([
        { $match: { owner: req.user._id } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Document.aggregate([
        { $match: { owner: req.user._id } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Document.find({ owner: req.user._id }).sort({ createdAt: -1 }).limit(5),
    ]);

    const counts = {
      Submitted: 0,
      'Under Review': 0,
      'Correction Required': 0,
      Approved: 0,
      Rejected: 0,
    };
    let total = 0;
    for (const item of statusAgg) {
      if (item._id in counts) {
        counts[item._id] = item.count;
      }
      total += item.count;
    }

    const categoryCounts = categoryAgg.map((item) => ({
      category: item._id,
      count: item.count,
    }));

    return res.status(200).json({
      workspace: 'user',
      title: 'Applicant Dashboard',
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
      },
      stats: {
        total,
        submitted: counts.Submitted,
        underReview: counts['Under Review'],
        correctionRequired: counts['Correction Required'],
        approved: counts.Approved,
        rejected: counts.Rejected,
      },
      categoryCounts,
      recentDocuments,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getUserDashboard };

import ChatMessage from "../models/ChatMessage.js";

/**
 * @desc    Get paginated chat history for an authorized project workspace
 * @route   GET /api/projects/:projectId/messages
 * @access  Private (Creator or Accepted Member)
 */
export const getProjectMessages = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const pageNum = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 30)
    );
    const skip = (pageNum - 1) * limitNum;

    const [latestMessages, total] = await Promise.all([
      ChatMessage.find({ project: projectId })
        .populate("sender", "name email githubUsername")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      ChatMessage.countDocuments({ project: projectId }),
    ]);

    // Reverse slice so messages display in chronological order (oldest -> newest)
    const messages = latestMessages.reverse();

    res.status(200).json({
      success: true,
      messages,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasMore: skip + latestMessages.length < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

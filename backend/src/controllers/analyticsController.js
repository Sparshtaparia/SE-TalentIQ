import User from "../models/User.js";
import Session from "../models/Session.js";
import AnalyticsMetric from "../models/AnalyticsMetric.js";
import Feedback from "../models/Feedback.js";

export async function getUserStats(req, res) {
  try {
    const { userId } = req.params;
    const requesterId = req.user._id.toString();

    // Users can only view their own stats unless they're an admin
    if (userId !== requesterId) {
      return res.status(403).json({ message: "Can only view your own stats" });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Get session statistics
    const hostedSessions = await Session.countDocuments({ host: userId, status: "completed" });
    const participatedSessions = await Session.countDocuments({ 
      participant: userId, 
      status: "completed" 
    });

    // Get feedback received
    const feedbacks = await Feedback.find({ evaluatedForUserId: userId });
    const avgScore = feedbacks.length > 0 
      ? feedbacks.reduce((sum, f) => sum + f.score, 0) / feedbacks.length 
      : 0;

    // Get metrics
    const metrics = await AnalyticsMetric.find({ userId });

    // Calculate improvement over time
    const lastMonthMetrics = await AnalyticsMetric.find({
      userId,
      createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });

    const languageStats = {};
    metrics.forEach(m => {
      if (m.metadata?.language) {
        languageStats[m.metadata.language] = (languageStats[m.metadata.language] || 0) + 1;
      }
    });

    res.json({
      user: {
        name: user.name,
        email: user.email,
        profileImage: user.profileImage
      },
      stats: {
        sessionsHosted: hostedSessions,
        sessionsParticipated: participatedSessions,
        totalSessions: hostedSessions + participatedSessions,
        averageRating: Math.round(avgScore * 10) / 10,
        feedbackCount: feedbacks.length,
        totalScore: user.stats?.totalScore || 0
      },
      languageStats,
      recentMetrics: lastMonthMetrics.slice(-10),
      allTimeMetrics: metrics.length
    });
  } catch (error) {
    console.error("Get user stats error:", error);
    res.status(500).json({ message: "Failed to get stats", error: error.message });
  }
}

export async function getLeaderboard(req, res) {
  try {
    const { limit = 10, metric = 'sessionsCompleted' } = req.query;
    const limitNum = Math.min(parseInt(limit), 100);

    let users = [];

    if (metric === 'sessionsCompleted') {
      users = await User.aggregate([
        {
          $lookup: {
            from: 'sessions',
            let: { userId: '$_id' },
            pipeline: [
              {
                $match: {
                  status: 'completed',
                  $expr: {
                    $or: [
                      { $eq: ['$host', '$$userId'] },
                      { $eq: ['$participant', '$$userId'] }
                    ]
                  }
                }
              },
              { $count: 'count' }
            ],
            as: 'sessionCount'
          }
        },
        {
          $project: {
            name: 1,
            profileImage: 1,
            email: 1,
            sessionsCompleted: { $arrayElemAt: ['$sessionCount.count', 0] }
          }
        },
        { $sort: { sessionsCompleted: -1 } },
        { $limit: limitNum }
      ]);
    } else if (metric === 'averageRating') {
      users = await Feedback.aggregate([
        { $group: { _id: '$evaluatedForUserId', avgScore: { $avg: '$score' }, count: { $sum: 1 } } },
        { $match: { count: { $gte: 3 } } }, // Only users with 3+ feedbacks
        { $sort: { avgScore: -1 } },
        { $limit: limitNum },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        {
          $project: {
            name: { $arrayElemAt: ['$user.name', 0] },
            profileImage: { $arrayElemAt: ['$user.profileImage', 0] },
            averageRating: '$avgScore',
            feedbackCount: '$count'
          }
        }
      ]);
    }

    res.json({
      leaderboard: users,
      metric,
      count: users.length
    });
  } catch (error) {
    console.error("Get leaderboard error:", error);
    res.status(500).json({ message: "Failed to get leaderboard", error: error.message });
  }
}

export async function getSessionReplay(req, res) {
  try {
    const { sessionId } = req.params;
    const requesterId = req.user._id.toString();

    const session = await Session.findById(sessionId)
      .populate('host', 'name profileImage')
      .populate('participant', 'name profileImage');

    if (!session) return res.status(404).json({ message: "Session not found" });

    // Check if user has access to this session
    const hasAccess = session.host._id.toString() === requesterId || 
                     (session.participant && session.participant._id.toString() === requesterId);
    
    if (!hasAccess) {
      return res.status(403).json({ message: "No access to this session replay" });
    }

    // Get all feedback for this session
    const feedbacks = await Feedback.find({ sessionId });

    res.json({
      session: {
        _id: session._id,
        problem: session.problem,
        difficulty: session.difficulty,
        status: session.status,
        host: session.host,
        participant: session.participant,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt
      },
      codeSnapshots: session.codeSnapshots,
      chatLogs: session.chatLogs,
      aiFeedbacks: session.aiFeedbacks,
      allFeedbacks: feedbacks,
      performanceMetrics: session.performanceMetrics,
      recordingUrl: session.recordingUrl
    });
  } catch (error) {
    console.error("Get session replay error:", error);
    res.status(500).json({ message: "Failed to get replay", error: error.message });
  }
}

export async function logEvent(req, res) {
  try {
    const { metricType, value = 1, metadata = {} } = req.body;

    if (!metricType) {
      return res.status(400).json({ message: "metricType is required" });
    }

    const metric = await AnalyticsMetric.create({
      userId: req.user._id,
      metricType,
      value,
      metadata
    });

    res.status(201).json({ metric });
  } catch (error) {
    console.error("Log event error:", error);
    res.status(500).json({ message: "Failed to log event", error: error.message });
  }
}

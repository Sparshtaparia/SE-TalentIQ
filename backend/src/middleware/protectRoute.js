import User from "../models/User.js";

export const protectRoute = async (req, res, next) => {
  try {
    // Check if Clerk auth exists
    if (!req.auth?.userId) {
      return res.status(401).json({ message: "No authorization token. Please login." });
    }

    // Find user by clerkId
    let user = await User.findOne({ clerkId: req.auth.userId });

    // Auto-create user if not found
    if (!user) {
      user = await User.create({
        clerkId: req.auth.userId,
        name: req.auth.userMetadata?.fullName || req.auth.username || 'Unknown User',
        email: req.auth.emailAddresses?.[0]?.emailAddress || '',
        profileImage: req.auth.imageUrl || req.auth.profileImageUrl || ''
      });
      console.log(`🆕 Auto-created user: ${user._id} for Clerk ID: ${req.auth.userId}`);
    }

    // Attach user to req
    req.user = {
      _id: user._id,
      clerkId: user.clerkId,
      name: user.name,
      email: user.email,
      profileImage: user.profileImage
    };

    next();
  } catch (error) {
    console.error("protectRoute error:", error);
    res.status(500).json({ message: "Server error in authentication" });
  }
};

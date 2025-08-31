// Social Post Types
export interface SocialPost {
  id: string;
  author: SocialUser;
  content: string;
  contentType: 'book_review' | 'book_club' | 'reading_update' | 'discussion' | 'general';
  book?: {
    id: string;
    title: string;
    author: string;
    coverImage?: string;
  };
  likes: number;
  comments: number;
  shares: number;
  isLiked: boolean;
  createdAt: string;
  tags: string[];
  media?: SocialMedia[];
  location?: string;
  privacy: 'public' | 'friends' | 'private';
}

// Social User Types
export interface SocialUser {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  bio?: string;
  isFollowing: boolean;
  isFollower?: boolean;
  mutualConnections?: number;
  verified?: boolean;
  online?: boolean;
  lastSeen?: string;
}

// Social Activity Types
export interface SocialActivity {
  id: string;
  type: 'post' | 'like' | 'comment' | 'follow' | 'join_club' | 'read_book' | 'review';
  user: SocialUser;
  target?: {
    id: string;
    type: string;
    title?: string;
  };
  metadata?: Record<string, any>;
  createdAt: string;
  isRead: boolean;
}

// User Connection Types
export interface UserConnection {
  id: string;
  name: string;
  username: string;
  avatar?: string;
  isFollowing: boolean;
  isFollower: boolean;
  mutualConnections: number;
  lastInteraction?: string;
  connectionStrength?: number;
  sharedInterests?: string[];
}

// Social Media Types
export interface SocialMedia {
  id: string;
  type: 'image' | 'video' | 'link';
  url: string;
  thumbnail?: string;
  caption?: string;
  metadata?: Record<string, any>;
}

// Social Feed Filters
export interface SocialFeedFilters {
  contentType?: string;
  author?: string;
  dateRange?: string;
  activityType?: string;
  tags?: string[];
  privacy?: string;
  location?: string;
}

// Social Feed Sort Options
export interface SocialFeedSort {
  field: 'recent' | 'popular' | 'trending' | 'following' | 'relevance';
  order: 'asc' | 'desc';
}

// Social Feed Query Parameters
export interface SocialFeedQuery {
  userId?: string;
  page: number;
  limit: number;
  filters?: SocialFeedFilters;
  sortBy?: string;
  sortOrder?: string;
  includeFollowing?: boolean;
  includeTrending?: boolean;
}

// Social Post Creation
export interface CreateSocialPostData {
  content: string;
  contentType: 'book_review' | 'book_club' | 'reading_update' | 'discussion' | 'general';
  bookId?: string;
  tags?: string[];
  privacy?: 'public' | 'friends' | 'private';
  location?: string;
  media?: File[];
}

// Social Post Update
export interface UpdateSocialPostData {
  id: string;
  content?: string;
  tags?: string[];
  privacy?: 'public' | 'friends' | 'private';
  location?: string;
}

// Social Interaction Types
export interface SocialInteraction {
  id: string;
  type: 'like' | 'comment' | 'share' | 'bookmark' | 'report';
  postId: string;
  userId: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

// Social Comment Types
export interface SocialComment {
  id: string;
  postId: string;
  author: SocialUser;
  content: string;
  parentCommentId?: string;
  likes: number;
  replies: number;
  isLiked: boolean;
  createdAt: string;
  updatedAt?: string;
  isEdited: boolean;
  isDeleted: boolean;
}

// Social Notification Types
export interface SocialNotification {
  id: string;
  userId: string;
  type: 'like' | 'comment' | 'follow' | 'mention' | 'club_invite' | 'reading_challenge';
  title: string;
  message: string;
  data?: Record<string, any>;
  isRead: boolean;
  createdAt: string;
  expiresAt?: string;
}

// Social Club Types
export interface SocialClub {
  id: string;
  name: string;
  description: string;
  category: string;
  privacy: 'public' | 'private' | 'invite_only';
  memberCount: number;
  maxMembers?: number;
  owner: SocialUser;
  moderators: SocialUser[];
  members: SocialUser[];
  rules?: string[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
  currentBook?: {
    id: string;
    title: string;
    author: string;
    coverImage?: string;
  };
  nextMeeting?: string;
  meetingFrequency?: string;
  location?: string;
}

// Social Club Membership
export interface SocialClubMembership {
  id: string;
  clubId: string;
  userId: string;
  role: 'owner' | 'moderator' | 'member' | 'pending';
  joinedAt: string;
  lastActive?: string;
  contributionScore?: number;
  isActive: boolean;
}

// Social Reading Challenge
export interface SocialReadingChallenge {
  id: string;
  title: string;
  description: string;
  goal: number;
  unit: 'books' | 'pages' | 'hours';
  startDate: string;
  endDate: string;
  participants: SocialUser[];
  progress: Record<string, number>;
  isActive: boolean;
  isPublic: boolean;
  tags: string[];
}

// Social Analytics
export interface SocialAnalytics {
  userId: string;
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalFollowers: number;
  totalFollowing: number;
  engagementRate: number;
  topPosts: SocialPost[];
  popularTags: string[];
  activityTrends: {
    date: string;
    posts: number;
    likes: number;
    comments: number;
  }[];
  followerGrowth: {
    date: string;
    followers: number;
  }[];
}

// Social Search Result
export interface SocialSearchResult {
  posts: SocialPost[];
  users: SocialUser[];
  clubs: SocialClub[];
  tags: string[];
  totalResults: number;
  searchQuery: string;
  filters: SocialFeedFilters;
  sortBy: string;
  sortOrder: string;
}

// Social Feed Response
export interface SocialFeedResponse {
  success: boolean;
  data: {
    data: SocialPost[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  message?: string;
}

// Social Connection Response
export interface SocialConnectionResponse {
  success: boolean;
  data: UserConnection[];
  message?: string;
}

// Social Activity Response
export interface SocialActivityResponse {
  success: boolean;
  data: {
    data: SocialActivity[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
  message?: string;
}

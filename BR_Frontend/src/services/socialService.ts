import api, { API_ENDPOINTS, ApiResponse, PaginationParams, PaginatedResponse, buildUrl } from './api';

// Social Types
export interface SocialUser {
  id: string;
  username: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  location?: string;
  website?: string;
  verified: boolean;
  followerCount: number;
  followingCount: number;
  postCount: number;
  reviewCount: number;
  readingLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  activityLevel: 'low' | 'medium' | 'high' | 'very_high';
  interests: string[];
  favoriteGenres: string[];
  lastActive: string;
  createdAt: string;
  isFollowing: boolean;
  isFollowedBy: boolean;
  connectionStatus: 'none' | 'pending' | 'connected' | 'blocked';
}

export interface SocialPost {
  id: string;
  author: SocialUser;
  content: string;
  images?: string[];
  book?: {
    id: string;
    title: string;
    author: string;
    coverImage?: string;
    rating: number;
  };
  likes: number;
  comments: number;
  shares: number;
  bookmarks: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
  type: 'review' | 'reading_update' | 'book_haul' | 'discussion' | 'recommendation' | 'general';
  tags: string[];
  privacy: 'public' | 'friends' | 'private';
  location?: string;
  mood?: string;
  readingProgress?: number;
  bookRating?: number;
}

export interface UserConnection {
  id: string;
  userId: string;
  targetUserId: string;
  status: 'pending' | 'accepted' | 'rejected' | 'blocked';
  type: 'follow' | 'friend' | 'colleague' | 'mentor';
  createdAt: string;
  updatedAt: string;
  targetUser: SocialUser;
}

export interface ActivityFeed {
  id: string;
  userId: string;
  type: 'post' | 'review' | 'follow' | 'like' | 'comment' | 'bookmark' | 'reading_update';
  data: any;
  timestamp: string;
  privacy: 'public' | 'friends' | 'private';
  metadata: Record<string, any>;
}

export interface FollowSuggestion {
  user: SocialUser;
  reason: string;
  score: number;
  mutualConnections: number;
  commonInterests: string[];
}

export interface SocialFilters extends PaginationParams {
  userId?: string;
  type?: string;
  tags?: string[];
  author?: string;
  dateFrom?: string;
  dateTo?: string;
  privacy?: string;
  location?: string;
  interests?: string[];
  readingLevel?: string;
  activityLevel?: string;
  connectionType?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SocialStats {
  totalPosts: number;
  totalUsers: number;
  totalConnections: number;
  activeUsers: number;
  postsByType: Record<string, number>;
  topTags: Array<{ tag: string; count: number }>;
  engagementRate: number;
  averageLikes: number;
  averageComments: number;
}

// Social Service
class SocialService {
  // User Discovery & Networking
  async discoverUsers(filters?: SocialFilters): Promise<PaginatedResponse<SocialUser>> {
    const response = await api.get(API_ENDPOINTS.USERS.DISCOVER, { params: filters });
    return response.data;
  }

  async getUserProfile(userId: string): Promise<SocialUser> {
    const response = await api.get(buildUrl(API_ENDPOINTS.USERS.BY_ID, { id: userId }));
    return response.data;
  }

  async updateUserProfile(userId: string, profileData: Partial<SocialUser>): Promise<ApiResponse<SocialUser>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.USERS.BY_ID, { id: userId }), profileData);
    return response.data;
  }

  // Following System
  async followUser(targetUserId: string): Promise<ApiResponse<UserConnection>> {
    const response = await api.post(API_ENDPOINTS.USERS.FOLLOW, { targetUserId });
    return response.data;
  }

  async unfollowUser(targetUserId: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.USERS.UNFOLLOW, { id: targetUserId }));
    return response.data;
  }

  async getFollowers(userId: string, filters?: SocialFilters): Promise<PaginatedResponse<SocialUser>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.USERS.FOLLOWERS, { id: userId }), { params: filters });
    return response.data;
  }

  async getFollowing(userId: string, filters?: SocialFilters): Promise<PaginatedResponse<SocialUser>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.USERS.FOLLOWING, { id: userId }), { params: filters });
    return response.data;
  }

  async getFollowSuggestions(userId: string, limit: number = 10): Promise<FollowSuggestion[]> {
    const response = await api.get(buildUrl(API_ENDPOINTS.USERS.SUGGESTIONS, { id: userId }), { params: { limit } });
    return response.data;
  }

  async getConnectionRequests(userId: string): Promise<UserConnection[]> {
    const response = await api.get(buildUrl(API_ENDPOINTS.USERS.REQUESTS, { id: userId }));
    return response.data;
  }

  async acceptConnectionRequest(requestId: string): Promise<ApiResponse<UserConnection>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.USERS.ACCEPT_REQUEST, { id: requestId }));
    return response.data;
  }

  async rejectConnectionRequest(requestId: string): Promise<ApiResponse<void>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.USERS.REJECT_REQUEST, { id: requestId }));
    return response.data;
  }

  // Social Posts
  async createPost(postData: Omit<SocialPost, 'id' | 'author' | 'createdAt' | 'updatedAt' | 'likes' | 'comments' | 'shares' | 'bookmarks' | 'isLiked' | 'isBookmarked' | 'isShared'>): Promise<ApiResponse<SocialPost>> {
    const response = await api.post(API_ENDPOINTS.SOCIAL.POSTS, postData);
    return response.data;
  }

  async getPosts(filters?: SocialFilters): Promise<PaginatedResponse<SocialPost>> {
    const response = await api.get(API_ENDPOINTS.SOCIAL.POSTS, { params: filters });
    return response.data;
  }

  async getPostById(postId: string): Promise<SocialPost> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.POSTS_BY_ID, { id: postId }));
    return response.data;
  }

  async updatePost(postId: string, postData: Partial<SocialPost>): Promise<ApiResponse<SocialPost>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.SOCIAL.POSTS_BY_ID, { id: postId }), postData);
    return response.data;
  }

  async deletePost(postId: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.SOCIAL.POSTS_BY_ID, { id: postId }));
    return response.data;
  }

  // Post Interactions
  async likePost(postId: string): Promise<ApiResponse<void>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.SOCIAL.LIKE_POST, { id: postId }));
    return response.data;
  }

  async unlikePost(postId: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.SOCIAL.LIKE_POST, { id: postId }));
    return response.data;
  }

  async bookmarkPost(postId: string): Promise<ApiResponse<void>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.SOCIAL.BOOKMARK_POST, { id: postId }));
    return response.data;
  }

  async unbookmarkPost(postId: string): Promise<ApiResponse<void>> {
    const response = await api.delete(buildUrl(API_ENDPOINTS.SOCIAL.BOOKMARK_POST, { id: postId }));
    return response.data;
  }

  async sharePost(postId: string, shareData: { platform: string; message?: string }): Promise<ApiResponse<void>> {
    const response = await api.post(buildUrl(API_ENDPOINTS.SOCIAL.SHARE_POST, { id: postId }), shareData);
    return response.data;
  }

  // Activity Feed
  async getActivityFeed(userId?: string, filters?: SocialFilters): Promise<PaginatedResponse<ActivityFeed>> {
    const endpoint = userId 
      ? buildUrl(API_ENDPOINTS.SOCIAL.ACTIVITY_FEED, { id: userId })
      : API_ENDPOINTS.SOCIAL.ACTIVITY_FEED;
    const response = await api.get(endpoint, { params: filters });
    return response.data;
  }

  async getPersonalizedFeed(userId: string, filters?: SocialFilters): Promise<PaginatedResponse<SocialPost>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.PERSONALIZED_FEED, { id: userId }), { params: filters });
    return response.data;
  }

  async getTrendingPosts(limit: number = 20): Promise<SocialPost[]> {
    const response = await api.get(API_ENDPOINTS.SOCIAL.TRENDING_POSTS, { params: { limit } });
    return response.data;
  }

  // Tags & Discovery
  async getTrendingTags(limit: number = 20): Promise<Array<{ tag: string; count: number; trend: 'up' | 'down' | 'stable' }>> {
    const response = await api.get(API_ENDPOINTS.SOCIAL.TRENDING_TAGS, { params: { limit } });
    return response.data;
  }

  async getPostsByTag(tag: string, filters?: SocialFilters): Promise<PaginatedResponse<SocialPost>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.POSTS_BY_TAG, { tag }), { params: filters });
    return response.data;
  }

  // Social Analytics
  async getSocialStats(filters?: SocialFilters): Promise<SocialStats> {
    const response = await api.get(API_ENDPOINTS.SOCIAL.STATS, { params: filters });
    return response.data;
  }

  async getUserSocialStats(userId: string): Promise<{
    posts: number;
    followers: number;
    following: number;
    totalLikes: number;
    totalComments: number;
    engagementRate: number;
    topPosts: SocialPost[];
    activityTrends: Array<{ date: string; posts: number; engagement: number }>;
  }> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.USER_STATS, { id: userId }));
    return response.data;
  }

  // Privacy & Settings
  async updatePrivacySettings(userId: string, settings: {
    profileVisibility: 'public' | 'friends' | 'private';
    postVisibility: 'public' | 'friends' | 'private';
    allowFollowRequests: boolean;
    allowMessages: boolean;
    showReadingActivity: boolean;
    showLocation: boolean;
  }): Promise<ApiResponse<void>> {
    const response = await api.put(buildUrl(API_ENDPOINTS.SOCIAL.PRIVACY_SETTINGS, { id: userId }), settings);
    return response.data;
  }

  async getPrivacySettings(userId: string): Promise<{
    profileVisibility: string;
    postVisibility: string;
    allowFollowRequests: boolean;
    allowMessages: boolean;
    showReadingActivity: boolean;
    showLocation: boolean;
  }> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.PRIVACY_SETTINGS, { id: userId }));
    return response.data;
  }

  // Search & Discovery
  async searchUsers(query: string, filters?: SocialFilters): Promise<PaginatedResponse<SocialUser>> {
    const response = await api.get(API_ENDPOINTS.SOCIAL.SEARCH_USERS, { params: { query, ...filters } });
    return response.data;
  }

  async searchPosts(query: string, filters?: SocialFilters): Promise<PaginatedResponse<SocialPost>> {
    const response = await api.get(API_ENDPOINTS.SOCIAL.SEARCH_POSTS, { params: { query, ...filters } });
    return response.data;
  }

  // Real-time Features
  async getNotifications(userId: string, unreadOnly: boolean = false): Promise<Array<{
    id: string;
    type: string;
    message: string;
    data: any;
    read: boolean;
    createdAt: string;
  }>> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.NOTIFICATIONS, { id: userId }), { 
      params: { unreadOnly } 
    });
    return response.data;
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse<void>> {
    const response = await api.patch(buildUrl(API_ENDPOINTS.SOCIAL.MARK_NOTIFICATION_READ, { id: notificationId }));
    return response.data;
  }

  // Export & Analytics
  async exportSocialData(userId: string, format: 'csv' | 'json' = 'csv'): Promise<Blob> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.EXPORT_DATA, { id: userId }), {
      params: { format },
      responseType: 'blob'
    });
    return response.data;
  }

  async getSocialInsights(userId: string, period: '7d' | '30d' | '90d' = '30d'): Promise<{
    topConnections: SocialUser[];
    engagementTrends: Array<{ date: string; posts: number; likes: number; comments: number }>;
    popularContent: SocialPost[];
    growthMetrics: { followers: number; posts: number; engagement: number };
  }> {
    const response = await api.get(buildUrl(API_ENDPOINTS.SOCIAL.INSIGHTS, { id: userId }), { params: { period } });
    return response.data;
  }
}

export default new SocialService();

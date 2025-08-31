import '@testing-library/jest-dom';

// Mock import.meta.env for Vite - Comprehensive approach
const mockImportMeta = {
  env: {
    VITE_API_BASE_URL: 'http://localhost:3000',
    VITE_APP_TITLE: 'Book Review App',
    VITE_APP_VERSION: '1.0.0',
    MODE: 'test',
    DEV: false,
    PROD: true,
    SSR: false,
  },
};

// Mock the entire import.meta object
Object.defineProperty(global, 'import', {
  value: { meta: mockImportMeta },
  writable: true,
  configurable: true,
});

// Also mock it as a global variable for compatibility
(global as any).import = { meta: mockImportMeta };

// Mock services
jest.mock('@/services/recommendationService', () => ({
  __esModule: true,
  default: {
    getBookRecommendations: jest.fn(),
    getReviewRecommendations: jest.fn(),
    getUserRecommendations: jest.fn(),
    getGenreRecommendations: jest.fn(),
    getHomepageRecommendations: jest.fn(),
  },
}));

jest.mock('@/services/bookService', () => ({
  __esModule: true,
  default: {
    getAllBooks: jest.fn(),
    getBookById: jest.fn(),
    createBook: jest.fn(),
    updateBook: jest.fn(),
    deleteBook: jest.fn(),
    searchBooks: jest.fn(),
    getGenres: jest.fn(),
    getLanguages: jest.fn(),
    getFormats: jest.fn(),
    getTopRatedBooks: jest.fn(),
    getBookAnalytics: jest.fn(),
    getGenrePerformance: jest.fn(),
    getBookClubs: jest.fn(),
    getUserBookClubs: jest.fn(),
    joinBookClub: jest.fn(),
    leaveBookClub: jest.fn(),
    createBookClubDiscussion: jest.fn(),
    getBookClubDiscussions: jest.fn(),
  },
}));

jest.mock('@/services/reviewService', () => ({
  __esModule: true,
  default: {
    getAllReviews: jest.fn(),
    getReviewById: jest.fn(),
    createReview: jest.fn(),
    updateReview: jest.fn(),
    deleteReview: jest.fn(),
    getBookReviews: jest.fn(),
    getUserReviews: jest.fn(),
    likeReview: jest.fn(),
    unlikeReview: jest.fn(),
    getReviewTrends: jest.fn(),
  },
}));

jest.mock('@/services/favoriteService', () => ({
  __esModule: true,
  default: {
    addToFavorites: jest.fn(),
    removeFromFavorites: jest.fn(),
    updateFavorite: jest.fn(),
    getUserFavorites: jest.fn(),
    getCurrentUserFavorites: jest.fn(),
    getReadingList: jest.fn(),
    isBookFavorited: jest.fn(),
    updateReadingProgress: jest.fn(),
    updateReadingStatus: jest.fn(),
    removeFromReadingList: jest.fn(),
  },
}));

jest.mock('@/services/contentService', () => ({
  __esModule: true,
  default: {
    getContent: jest.fn(),
    getContentStats: jest.fn(),
    getContentTypes: jest.fn(),
    getModerationQueue: jest.fn(),
    createContent: jest.fn(),
    updateContent: jest.fn(),
    publishContent: jest.fn(),
    deleteContent: jest.fn(),
    moderateContent: jest.fn(),
    getPublishingWorkflows: jest.fn(),
    getApprovals: jest.fn(),
    getScheduledContent: jest.fn(),
    getPublishingTemplates: jest.fn(),
    createPublishingWorkflow: jest.fn(),
    updatePublishingWorkflow: jest.fn(),
    deletePublishingWorkflow: jest.fn(),
    approveContent: jest.fn(),
    rejectContent: jest.fn(),
  },
}));

jest.mock('@/services/mediaService', () => ({
  __esModule: true,
  default: {
    getMedia: jest.fn(),
    getMediaStats: jest.fn(),
    getStorageQuota: jest.fn(),
    uploadFile: jest.fn(),
    deleteMedia: jest.fn(),
    validateFile: jest.fn(),
    isImage: jest.fn(),
    isVideo: jest.fn(),
    isAudio: jest.fn(),
    isDocument: jest.fn(),
    getFileType: jest.fn(),
    formatFileSize: jest.fn(),
    getFileTypeIcon: jest.fn(),
  },
}));

jest.mock('@/services/socialService', () => ({
  __esModule: true,
  default: {
    getPosts: jest.fn(),
    createPost: jest.fn(),
    likePost: jest.fn(),
    unlikePost: jest.fn(),
    bookmarkPost: jest.fn(),
    unbookmarkPost: jest.fn(),
    getTrendingTags: jest.fn(),
    getSocialStats: jest.fn(),
    discoverUsers: jest.fn(),
    followUser: jest.fn(),
    unfollowUser: jest.fn(),
    getFollowers: jest.fn(),
    getFollowing: jest.fn(),
    getFollowSuggestions: jest.fn(),
    getConnectionRequests: jest.fn(),
    acceptConnectionRequest: jest.fn(),
    rejectConnectionRequest: jest.fn(),
    getUserProfile: jest.fn(),
    updateUserProfile: jest.fn(),
    getActivityFeed: jest.fn(),
    getPersonalizedFeed: jest.fn(),
    getTrendingPosts: jest.fn(),
    getPostsByTag: jest.fn(),
    getUserSocialStats: jest.fn(),
    updatePrivacySettings: jest.fn(),
    getPrivacySettings: jest.fn(),
    searchUsers: jest.fn(),
    searchPosts: jest.fn(),
    getNotifications: jest.fn(),
    markNotificationAsRead: jest.fn(),
    exportSocialData: jest.fn(),
    getSocialInsights: jest.fn(),
  },
}));

// Mock react-router-dom
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => jest.fn(),
  useParams: () => ({}),
  useLocation: () => ({ pathname: '/' }),
}));

// Global test utilities
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  unobserve: jest.fn(),
  disconnect: jest.fn(),
}));

global.matchMedia = jest.fn().mockImplementation(query => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: jest.fn(),
  removeListener: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  dispatchEvent: jest.fn(),
}));

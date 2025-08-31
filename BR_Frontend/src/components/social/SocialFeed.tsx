import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ChatBubbleLeftIcon, 
  HeartIcon, 
  BookmarkIcon, 
  ShareIcon,
  EllipsisHorizontalIcon,
  PhotoIcon,
  BookOpenIcon,
  StarIcon,
  UserIcon,
  ClockIcon,
  EyeIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  FlagIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid, BookmarkIcon as BookmarkIconSolid } from '@heroicons/react/24/solid';

interface SocialFeedProps {
  className?: string;
  userId?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  limit?: number;
}

interface SocialPost {
  id: string;
  author: {
    id: string;
    name: string;
    username: string;
    avatar: string | null;
    verified: boolean;
  };
  content: string;
  images?: string[];
  book?: {
    id: string;
    title: string;
    author: string;
    coverImage: string | null;
    rating: number;
  };
  likes: number;
  comments: number;
  shares: number;
  bookmarks: number;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
  type: 'review' | 'reading_update' | 'book_haul' | 'discussion' | 'recommendation';
  tags: string[];
}

const SocialFeed: React.FC<SocialFeedProps> = ({
  className = '',
  userId,
  showFilters = true,
  showPagination = true,
  limit = 20
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    postType: '',
    tags: '',
    author: '',
    dateRange: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [sortBy, setSortBy] = useState<'latest' | 'popular' | 'trending' | 'following'>('latest');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedPostType, setSelectedPostType] = useState<SocialPost['type']>('discussion');
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // Fetch social feed
  const { data: feedData, isLoading, error, refetch } = useQuery({
    queryKey: ['social-feed', currentPage, filters, sortBy, limit],
    queryFn: () => fetchSocialFeed({
      userId,
      page: currentPage,
      limit,
      filters,
      sortBy
    }),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch trending tags
  const { data: trendingTagsData } = useQuery({
    queryKey: ['trending-tags'],
    queryFn: () => fetchTrendingTags(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Like post mutation
  const likePostMutation = useMutation({
    mutationFn: (postId: string) => likePost(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['social-feed']);
    },
  });

  // Unlike post mutation
  const unlikePostMutation = useMutation({
    mutationFn: (postId: string) => unlikePost(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['social-feed']);
    },
  });

  // Bookmark post mutation
  const bookmarkPostMutation = useMutation({
    mutationFn: (postId: string) => bookmarkPost(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['social-feed']);
    },
  });

  // Remove bookmark mutation
  const removeBookmarkMutation = useMutation({
    mutationFn: (postId: string) => removeBookmark(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['social-feed']);
    },
  });

  // Create post mutation
  const createPostMutation = useMutation({
    mutationFn: (postData: any) => createPost(postData),
    onSuccess: () => {
      queryClient.invalidateQueries(['social-feed']);
      setShowCreatePost(false);
      setNewPostContent('');
      setSelectedPostType('discussion');
      setSelectedBook(null);
      setSelectedTags([]);
    },
  });

  // Mock functions - replace with actual service calls
  const fetchSocialFeed = async (params: any) => {
    // Mock implementation
    return {
      success: true,
      data: {
        data: mockPosts,
        pagination: {
          total: mockPosts.length,
          page: 1,
          limit: 20,
          totalPages: 1
        }
      }
    };
  };

  const fetchTrendingTags = async () => {
    // Mock implementation
    return {
      success: true,
      data: ['#bookstagram', '#reading', '#bookreview', '#bookhaul', '#bookclub', '#literature', '#fiction', '#nonfiction']
    };
  };

  const likePost = async (postId: string) => {
    // Mock implementation
    return { success: true };
  };

  const unlikePost = async (postId: string) => {
    // Mock implementation
    return { success: true };
  };

  const bookmarkPost = async (postId: string) => {
    // Mock implementation
    return { success: true };
  };

  const removeBookmark = async (postId: string) => {
    // Mock implementation
    return { success: true };
  };

  const createPost = async (postData: any) => {
    // Mock implementation
    return { success: true };
  };

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Implement search within posts
      setCurrentPage(1);
    }
  };

  // Handle filter changes
  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      postType: '',
      tags: '',
      author: '',
      dateRange: ''
    });
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Handle sort changes
  const handleSortChange = (field: typeof sortBy) => {
    setSortBy(field);
    setCurrentPage(1);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle like/unlike post
  const handleLikePost = (postId: string, isLiked: boolean) => {
    if (isLiked) {
      unlikePostMutation.mutate(postId);
    } else {
      likePostMutation.mutate(postId);
    }
  };

  // Handle bookmark/unbookmark post
  const handleBookmarkPost = (postId: string, isBookmarked: boolean) => {
    if (isBookmarked) {
      removeBookmarkMutation.mutate(postId);
    } else {
      bookmarkPostMutation.mutate(postId);
    }
  };

  // Handle create post
  const handleCreatePost = () => {
    if (newPostContent.trim()) {
      createPostMutation.mutate({
        content: newPostContent,
        type: selectedPostType,
        bookId: selectedBook?.id,
        tags: selectedTags
      });
    }
  };

  // Handle tag selection
  const handleTagToggle = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  // Mock data
  const mockPosts: SocialPost[] = [
    {
      id: 'post1',
      author: {
        id: 'user1',
        name: 'John Doe',
        username: 'johndoe',
        avatar: null,
        verified: true
      },
      content: 'Just finished reading "The Great Gatsby" and I\'m absolutely blown away by Fitzgerald\'s prose. The way he captures the essence of the American Dream and its corruption is masterful. Highly recommend! 📚✨',
      images: [],
      book: {
        id: 'book1',
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        coverImage: null,
        rating: 5
      },
      likes: 24,
      comments: 8,
      shares: 3,
      bookmarks: 12,
      isLiked: false,
      isBookmarked: false,
      createdAt: '2024-01-15T10:30:00Z',
      type: 'review',
      tags: ['#classic', '#american-literature', '#bookreview']
    },
    {
      id: 'post2',
      author: {
        id: 'user2',
        name: 'Jane Smith',
        username: 'janesmith',
        avatar: null,
        verified: false
      },
      content: 'My weekend book haul! Can\'t wait to dive into these new reads. Any recommendations on which one to start with? 📖',
      images: [],
      book: null,
      likes: 18,
      comments: 15,
      shares: 2,
      bookmarks: 7,
      isLiked: true,
      isBookmarked: true,
      createdAt: '2024-01-15T09:15:00Z',
      type: 'book_haul',
      tags: ['#bookhaul', '#newbooks', '#reading']
    },
    {
      id: 'post3',
      author: {
        id: 'user3',
        name: 'Mike Johnson',
        username: 'mikejohnson',
        avatar: null,
        verified: true
      },
      content: 'Currently reading "Dune" and I\'m about 60% through. The world-building is incredible, but I\'m finding the political intrigue a bit complex. Anyone else reading this? Thoughts? 🤔',
      images: [],
      book: {
        id: 'book2',
        title: 'Dune',
        author: 'Frank Herbert',
        coverImage: null,
        rating: 4
      },
      likes: 31,
      comments: 22,
      shares: 5,
      bookmarks: 18,
      isLiked: false,
      isBookmarked: false,
      createdAt: '2024-01-15T08:00:00Z',
      type: 'reading_update',
      tags: ['#dune', '#scifi', '#reading-progress', '#bookdiscussion']
    }
  ];

  const posts = feedData?.data?.data || [];
  const trendingTags = trendingTagsData?.data || [];
  const pagination = feedData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading social feed. Please try again.</div>
        <button 
          onClick={() => refetch()}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <ChatBubbleLeftIcon className="h-6 w-6 text-blue-600 mr-2" />
              Social Feed
            </h1>
            <p className="text-gray-600">Connect with fellow readers and share your reading journey</p>
          </div>
          
          <div className="flex space-x-3">
            <button 
              onClick={() => setShowCreatePost(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="h-4 w-4 mr-2 inline" />
              Create Post
            </button>
          </div>
        </div>
      </div>

      {/* Trending Tags */}
      {trendingTags.length > 0 && (
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Trending Tags</h3>
          <div className="flex flex-wrap gap-2">
            {trendingTags.map((tag) => (
              <button
                key={tag}
                onClick={() => handleFilterChange('tags', tag)}
                className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full hover:bg-blue-200 transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar - Filters */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-4 sticky top-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Filters</h3>
            
            {/* Post Type Filter */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Post Type</label>
              <select
                value={filters.postType}
                onChange={(e) => handleFilterChange('postType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Types</option>
                <option value="review">Reviews</option>
                <option value="reading_update">Reading Updates</option>
                <option value="book_haul">Book Hauls</option>
                <option value="discussion">Discussions</option>
                <option value="recommendation">Recommendations</option>
              </select>
            </div>

            {/* Date Range Filter */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
              <select
                value={filters.dateRange}
                onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Time</option>
                <option value="today">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
              </select>
            </div>

            {/* Sort Options */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
              <div className="space-y-2">
                {[
                  { value: 'latest', label: 'Latest' },
                  { value: 'popular', label: 'Most Popular' },
                  { value: 'trending', label: 'Trending' },
                  { value: 'following', label: 'Following' }
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => handleSortChange(option.value as any)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                      sortBy === option.value
                        ? 'bg-blue-100 text-blue-800'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Clear Filters */}
            <button
              onClick={clearFilters}
              className="w-full px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
            >
              Clear All Filters
            </button>
          </div>
        </div>

        {/* Main Feed */}
        <div className="lg:col-span-3">
          {/* Search */}
          <div className="bg-white rounded-lg shadow p-4 mb-6">
            <div className="relative">
              <input
                type="text"
                placeholder="Search posts, authors, or books..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <BookOpenIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading posts...</p>
            </div>
          )}

          {/* Posts Feed */}
          {!isLoading && (
            <div className="space-y-6">
              {posts.length > 0 ? (
                <>
                  {/* Results Count */}
                  {pagination && (
                    <div className="text-center text-sm text-gray-600">
                      Showing {posts.length} of {pagination.total} posts
                    </div>
                  )}

                  {/* Posts */}
                  {posts.map((post) => (
                    <div key={post.id} className="bg-white rounded-lg shadow p-6">
                      {/* Post Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                            {post.author.avatar ? (
                              <img
                                src={post.author.avatar}
                                alt={post.author.name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <UserIcon className="h-5 w-5 text-gray-400" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <h3 className="font-semibold text-gray-900">{post.author.name}</h3>
                              {post.author.verified && (
                                <span className="text-blue-600" title="Verified">✓</span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">@{post.author.username}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500">
                          <ClockIcon className="h-4 w-4" />
                          <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                          <button className="p-1 hover:bg-gray-100 rounded">
                            <EllipsisHorizontalIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Post Type Badge */}
                      <div className="mb-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          post.type === 'review' ? 'bg-green-100 text-green-800' :
                          post.type === 'reading_update' ? 'bg-blue-100 text-blue-800' :
                          post.type === 'book_haul' ? 'bg-purple-100 text-purple-800' :
                          post.type === 'discussion' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {post.type.replace('_', ' ')}
                        </span>
                      </div>

                      {/* Post Content */}
                      <div className="mb-4">
                        <p className="text-gray-900 whitespace-pre-wrap">{post.content}</p>
                      </div>

                      {/* Book Information */}
                      {post.book && (
                        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                              {post.book.coverImage ? (
                                <img
                                  src={post.book.coverImage}
                                  alt={post.book.title}
                                  className="w-16 h-16 rounded object-cover"
                                />
                              ) : (
                                <BookOpenIcon className="h-8 w-8 text-gray-400" />
                              )}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{post.book.title}</h4>
                              <p className="text-sm text-gray-600">by {post.book.author}</p>
                              <div className="flex items-center mt-1">
                                {[...Array(5)].map((_, i) => (
                                  <StarIcon
                                    key={i}
                                    className={`h-4 w-4 ${
                                      i < post.book.rating
                                        ? 'text-yellow-400 fill-current'
                                        : 'text-gray-300'
                                    }`}
                                  />
                                ))}
                                <span className="ml-1 text-sm text-gray-600">{post.book.rating}/5</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Post Tags */}
                      {post.tags.length > 0 && (
                        <div className="mb-4">
                          <div className="flex flex-wrap gap-2">
                            {post.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Post Actions */}
                      <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                        <div className="flex items-center space-x-6">
                          {/* Like Button */}
                          <button
                            onClick={() => handleLikePost(post.id, post.isLiked)}
                            className="flex items-center space-x-2 text-gray-500 hover:text-red-500 transition-colors"
                          >
                            {post.isLiked ? (
                              <HeartIconSolid className="h-5 w-5 text-red-500" />
                            ) : (
                              <HeartIcon className="h-5 w-5" />
                            )}
                            <span className="text-sm">{post.likes}</span>
                          </button>

                          {/* Comment Button */}
                          <button className="flex items-center space-x-2 text-gray-500 hover:text-blue-500 transition-colors">
                            <ChatBubbleLeftIcon className="h-5 w-5" />
                            <span className="text-sm">{post.comments}</span>
                          </button>

                          {/* Share Button */}
                          <button className="flex items-center space-x-2 text-gray-500 hover:text-green-500 transition-colors">
                            <ShareIcon className="h-5 w-5" />
                            <span className="text-sm">{post.shares}</span>
                          </button>
                        </div>

                        {/* Bookmark Button */}
                        <button
                          onClick={() => handleBookmarkPost(post.id, post.isBookmarked)}
                          className={`p-2 rounded-full transition-colors ${
                            post.isBookmarked
                              ? 'text-blue-600 bg-blue-50'
                              : 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'
                          }`}
                        >
                          {post.isBookmarked ? (
                            <BookmarkIconSolid className="h-5 w-5" />
                          ) : (
                            <BookmarkIcon className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <div className="text-center py-12">
                  <ChatBubbleLeftIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No posts found</h3>
                  <p className="text-gray-600 mb-4">
                    Try adjusting your filters or be the first to create a post!
                  </p>
                  <button
                    onClick={() => setShowCreatePost(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Create First Post
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Pagination */}
          {showPagination && pagination && totalPages > 1 && (
            <div className="mt-6 flex justify-center">
              <nav className="flex items-center space-x-2">
                {/* Previous Page */}
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                {[...Array(totalPages)].map((_, i) => {
                  const page = i + 1;
                  const isCurrentPage = page === currentPage;
                  
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 2 && page <= currentPage + 2)
                  ) {
                    return (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`px-3 py-2 text-sm font-medium rounded-md ${
                          isCurrentPage
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  } else if (
                    page === currentPage - 3 ||
                    page === currentPage + 3
                  ) {
                    return <span key={page} className="px-3 py-2 text-gray-500">...</span>;
                  }
                  return null;
                })}

                {/* Next Page */}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl mx-4 w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Create New Post</h3>
              <button
                onClick={() => setShowCreatePost(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircleIcon className="h-6 w-6" />
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleCreatePost();
            }}>
              <div className="space-y-4">
                {/* Post Type Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Post Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { value: 'discussion', label: 'Discussion', icon: ChatBubbleLeftIcon },
                      { value: 'review', label: 'Review', icon: StarIcon },
                      { value: 'reading_update', label: 'Reading Update', icon: BookOpenIcon },
                      { value: 'book_haul', label: 'Book Haul', icon: PhotoIcon }
                    ].map((type) => (
                      <button
                        key={type.value}
                        type="button"
                        onClick={() => setSelectedPostType(type.value as any)}
                        className={`p-3 border rounded-lg text-left transition-colors ${
                          selectedPostType === type.value
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <type.icon className="h-5 w-5 text-gray-600 mb-1" />
                        <div className="text-sm font-medium text-gray-900">{type.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Post Content */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">What's on your mind?</label>
                  <textarea
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Share your thoughts, book review, or reading update..."
                    required
                  />
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tags (optional)</label>
                  <div className="flex flex-wrap gap-2">
                    {trendingTags.slice(0, 8).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleTagToggle(tag)}
                        className={`px-3 py-1 rounded-full text-sm transition-colors ${
                          selectedTags.includes(tag)
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreatePost(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newPostContent.trim() || createPostMutation.isLoading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {createPostMutation.isLoading ? 'Creating...' : 'Create Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SocialFeed;

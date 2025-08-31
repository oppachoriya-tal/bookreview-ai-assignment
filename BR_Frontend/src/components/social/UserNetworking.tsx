import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  UserIcon, 
  UserPlusIcon, 
  UserMinusIcon, 
  MagnifyingGlassIcon,
  FunnelIcon,
  GlobeAltIcon,
  MapPinIcon,
  BookOpenIcon,
  StarIcon,
  HeartIcon,
  ChatBubbleLeftIcon,
  EyeIcon,
  ClockIcon,
  TagIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlusIcon,
  MinusIcon
} from '@heroicons/react/24/outline';
import { UserConnection, SocialUser } from '@/types/social';

interface UserNetworkingProps {
  className?: string;
  userId?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  limit?: number;
}

const UserNetworking: React.FC<UserNetworkingProps> = ({
  className = '',
  userId,
  showFilters = true,
  showPagination = true,
  limit = 20
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    location: '',
    interests: '',
    readingLevel: '',
    activityLevel: '',
    connectionType: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'activity' | 'connections' | 'location' | 'interests'>('relevance');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedUser, setSelectedUser] = useState<SocialUser | null>(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [activeTab, setActiveTab] = useState<'discover' | 'connections' | 'requests' | 'suggestions'>('discover');
  const queryClient = useQueryClient();

  // Fetch users for discovery
  const { data: discoverData, isLoading, error, refetch } = useQuery({
    queryKey: ['user-discovery', currentPage, filters, sortBy, sortOrder, limit],
    queryFn: () => fetchUserDiscovery({
      userId,
      page: currentPage,
      limit,
      filters,
      sortBy,
      sortOrder
    }),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch user connections
  const { data: connectionsData } = useQuery({
    queryKey: ['user-connections', userId],
    queryFn: () => fetchUserConnections(userId),
    enabled: !!userId && activeTab === 'connections',
    staleTime: 5 * 60 * 1000,
  });

  // Fetch connection requests
  const { data: requestsData } = useQuery({
    queryKey: ['connection-requests', userId],
    queryFn: () => fetchConnectionRequests(userId),
    enabled: !!userId && activeTab === 'requests',
    staleTime: 2 * 60 * 1000,
  });

  // Fetch user suggestions
  const { data: suggestionsData } = useQuery({
    queryKey: ['user-suggestions', userId],
    queryFn: () => fetchUserSuggestions(userId),
    enabled: !!userId && activeTab === 'suggestions',
    staleTime: 10 * 60 * 1000,
  });

  // Follow user mutation
  const followUserMutation = useMutation({
    mutationFn: (targetUserId: string) => followUser(targetUserId),
    onSuccess: () => {
      queryClient.invalidateQueries(['user-discovery']);
      queryClient.invalidateQueries(['user-connections']);
      queryClient.invalidateQueries(['user-suggestions']);
    },
  });

  // Unfollow user mutation
  const unfollowUserMutation = useMutation({
    mutationFn: (targetUserId: string) => unfollowUser(targetUserId),
    onSuccess: () => {
      queryClient.invalidateQueries(['user-discovery']);
      queryClient.invalidateQueries(['user-connections']);
      queryClient.invalidateQueries(['user-suggestions']);
    },
  });

  // Accept connection request mutation
  const acceptRequestMutation = useMutation({
    mutationFn: (requestId: string) => acceptConnectionRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries(['connection-requests']);
      queryClient.invalidateQueries(['user-connections']);
    },
  });

  // Reject connection request mutation
  const rejectRequestMutation = useMutation({
    mutationFn: (requestId: string) => rejectConnectionRequest(requestId),
    onSuccess: () => {
      queryClient.invalidateQueries(['connection-requests']);
    },
  });

  // Mock functions - replace with actual service calls
  const fetchUserDiscovery = async (params: any) => {
    // Mock implementation
    return {
      success: true,
      data: {
        data: mockUsers,
        pagination: {
          total: mockUsers.length,
          page: 1,
          limit: 20,
          totalPages: 1
        }
      }
    };
  };

  const fetchUserConnections = async (userId: string) => {
    // Mock implementation
    return {
      success: true,
      data: mockConnections
    };
  };

  const fetchConnectionRequests = async (userId: string) => {
    // Mock implementation
    return {
      success: true,
      data: mockConnectionRequests
    };
  };

  const fetchUserSuggestions = async (userId: string) => {
    // Mock implementation
    return {
      success: true,
      data: mockUserSuggestions
    };
  };

  const followUser = async (targetUserId: string) => {
    // Mock implementation
    return { success: true };
  };

  const unfollowUser = async (targetUserId: string) => {
    // Mock implementation
    return { success: true };
  };

  const acceptConnectionRequest = async (requestId: string) => {
    // Mock implementation
    return { success: true };
  };

  const rejectConnectionRequest = async (requestId: string) => {
    // Mock implementation
    return { success: true };
  };

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Implement search within users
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
      location: '',
      interests: '',
      readingLevel: '',
      activityLevel: '',
      connectionType: ''
    });
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Handle sort changes
  const handleSortChange = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle follow/unfollow user
  const handleFollowUser = (targetUserId: string, isFollowing: boolean) => {
    if (isFollowing) {
      unfollowUserMutation.mutate(targetUserId);
    } else {
      followUserMutation.mutate(targetUserId);
    }
  };

  // Handle connection request
  const handleConnectionRequest = (requestId: string, action: 'accept' | 'reject') => {
    if (action === 'accept') {
      acceptRequestMutation.mutate(requestId);
    } else {
      rejectRequestMutation.mutate(requestId);
    }
  };

  // Mock data
  const mockUsers: SocialUser[] = [
    {
      id: 'user1',
      name: 'John Doe',
      username: 'johndoe',
      avatar: null,
      bio: 'Passionate reader of classic literature and contemporary fiction',
      isFollowing: false,
      isFollower: false,
      mutualConnections: 5,
      verified: true,
      online: true,
      lastSeen: '2024-01-15T10:30:00Z'
    },
    {
      id: 'user2',
      name: 'Jane Smith',
      username: 'janesmith',
      avatar: null,
      bio: 'Mystery and thriller enthusiast. Always looking for the next great read!',
      isFollowing: true,
      isFollower: false,
      mutualConnections: 3,
      verified: false,
      online: false,
      lastSeen: '2024-01-15T09:15:00Z'
    },
    {
      id: 'user3',
      name: 'Mike Johnson',
      username: 'mikejohnson',
      avatar: null,
      bio: 'Sci-fi and fantasy lover. Building my own world through books.',
      isFollowing: false,
      isFollower: true,
      mutualConnections: 8,
      verified: true,
      online: true,
      lastSeen: '2024-01-15T11:00:00Z'
    }
  ];

  const mockConnections: UserConnection[] = [
    {
      id: 'user1',
      name: 'John Doe',
      username: 'johndoe',
      avatar: null,
      isFollowing: true,
      isFollower: true,
      mutualConnections: 5,
      lastInteraction: '2024-01-15T10:30:00Z',
      connectionStrength: 0.8,
      sharedInterests: ['classic-literature', 'contemporary-fiction']
    },
    {
      id: 'user2',
      name: 'Jane Smith',
      username: 'janesmith',
      avatar: null,
      isFollowing: true,
      isFollower: false,
      mutualConnections: 3,
      lastInteraction: '2024-01-14T15:20:00Z',
      connectionStrength: 0.6,
      sharedInterests: ['mystery', 'thriller']
    }
  ];

  const mockConnectionRequests: any[] = [
    {
      id: 'req1',
      fromUser: {
        id: 'user4',
        name: 'Sarah Wilson',
        username: 'sarahwilson',
        avatar: null,
        bio: 'Historical fiction lover and book club organizer',
        isFollowing: false
      },
      message: 'Hi! I noticed we both love historical fiction. Would love to connect!',
      createdAt: '2024-01-15T08:00:00Z'
    }
  ];

  const mockUserSuggestions: SocialUser[] = [
    {
      id: 'user5',
      name: 'Alex Brown',
      username: 'alexbrown',
      avatar: null,
      bio: 'Non-fiction reader, especially biographies and history',
      isFollowing: false,
      isFollower: false,
      mutualConnections: 4,
      verified: false,
      online: false,
      lastSeen: '2024-01-15T07:30:00Z'
    }
  ];

  const users = discoverData?.data?.data || [];
  const connections = connectionsData?.data || [];
  const requests = requestsData?.data || [];
  const suggestions = suggestionsData?.data || [];
  const pagination = discoverData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading user networking. Please try again.</div>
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
              <UserIcon className="h-6 w-6 text-green-600 mr-2" />
              User Networking
            </h1>
            <p className="text-gray-600">Connect with fellow readers and build your reading community</p>
          </div>
          
          <div className="flex space-x-3">
            <button className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors">
              <PlusIcon className="h-4 w-4 mr-2 inline" />
              Invite Friends
            </button>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
              <GlobeAltIcon className="h-4 w-4 mr-2 inline" />
              Browse Communities
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'discover', label: 'Discover Users', icon: UserIcon },
              { id: 'connections', label: 'My Connections', icon: UserPlusIcon },
              { id: 'requests', label: 'Connection Requests', icon: CheckCircleIcon },
              { id: 'suggestions', label: 'Suggestions', icon: StarIcon }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.id
                    ? 'border-green-500 text-green-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Search and Filters */}
          {showFilters && (
            <div className="mb-6">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Search */}
                <div className="flex-1">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={`Search ${activeTab === 'discover' ? 'users' : activeTab === 'connections' ? 'connections' : activeTab === 'requests' ? 'requests' : 'suggestions'}...`}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                    <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                  </div>
                </div>

                {/* Filter Toggle */}
                <button
                  onClick={() => setShowFiltersPanel(!showFiltersPanel)}
                  className="flex items-center px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  <FunnelIcon className="h-5 w-5 mr-2" />
                  Filters
                </button>

                {/* Sort */}
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [field, order] = e.target.value.split('-');
                    setSortBy(field as typeof sortBy);
                    setSortOrder(order as typeof sortOrder);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="relevance-desc">Most Relevant</option>
                  <option value="activity-desc">Most Active</option>
                  <option value="connections-desc">Most Connections</option>
                  <option value="location-asc">Location</option>
                  <option value="interests-asc">Interests</option>
                </select>
              </div>

                                {/* Filter Panel */}
                  {showFiltersPanel && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Location Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                      <input
                        type="text"
                        value={filters.location}
                        onChange={(e) => handleFilterChange('location', e.target.value)}
                        placeholder="Filter by location..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      />
                    </div>

                    {/* Interests Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Interests</label>
                      <select
                        value={filters.interests}
                        onChange={(e) => handleFilterChange('interests', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">All Interests</option>
                        <option value="classic-literature">Classic Literature</option>
                        <option value="contemporary-fiction">Contemporary Fiction</option>
                        <option value="mystery">Mystery</option>
                        <option value="thriller">Thriller</option>
                        <option value="sci-fi">Science Fiction</option>
                        <option value="fantasy">Fantasy</option>
                        <option value="non-fiction">Non-Fiction</option>
                        <option value="biography">Biography</option>
                      </select>
                    </div>

                    {/* Reading Level Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Reading Level</label>
                      <select
                        value={filters.readingLevel}
                        onChange={(e) => handleFilterChange('readingLevel', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">All Levels</option>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                        <option value="expert">Expert</option>
                      </select>
                    </div>

                    {/* Activity Level Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Activity Level</label>
                      <select
                        value={filters.activityLevel}
                        onChange={(e) => handleFilterChange('activityLevel', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">All Activity Levels</option>
                        <option value="very-active">Very Active</option>
                        <option value="active">Active</option>
                        <option value="moderate">Moderate</option>
                        <option value="occasional">Occasional</option>
                      </select>
                    </div>

                    {/* Clear Filters */}
                    <div className="flex items-end">
                      <button
                        onClick={clearFilters}
                        className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
                      >
                        Clear All Filters
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading users...</p>
            </div>
          )}

          {/* Content based on active tab */}
          {!isLoading && (
            <>
              {/* Discover Users Tab */}
              {activeTab === 'discover' && (
                <div className="space-y-4">
                  {users.length > 0 ? (
                    <>
                      {/* Results Count */}
                      {pagination && (
                        <div className="text-center text-sm text-gray-600">
                          Found {pagination.total} user{pagination.total !== 1 ? 's' : ''} to connect with
                        </div>
                      )}

                      {/* Users Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {users.map((user) => (
                          <div key={user.id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                            {/* User Header */}
                            <div className="p-4 border-b border-gray-200">
                              <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center space-x-3">
                                  <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                                    {user.avatar ? (
                                      <img
                                        src={user.avatar}
                                        alt={user.name}
                                        className="w-12 h-12 rounded-full object-cover"
                                      />
                                    ) : (
                                      <UserIcon className="h-6 w-6 text-gray-400" />
                                    )}
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-gray-900">{user.name}</h3>
                                    <p className="text-sm text-gray-500">@{user.username}</p>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  {user.verified && (
                                    <CheckCircleIcon className="h-4 w-4 text-blue-600" title="Verified" />
                                  )}
                                  {user.online && (
                                    <div className="w-2 h-2 bg-green-500 rounded-full" title="Online"></div>
                                  )}
                                </div>
                              </div>
                              
                              {user.bio && (
                                <p className="text-gray-600 text-sm mb-3">{user.bio}</p>
                              )}
                              
                              {/* User Stats */}
                              <div className="flex items-center justify-between text-sm text-gray-500">
                                <div className="flex items-center">
                                  <UserIcon className="h-4 w-4 mr-1" />
                                  {user.mutualConnections} mutual
                                </div>
                                <div className="flex items-center">
                                  <ClockIcon className="h-4 w-4 mr-1" />
                                  {new Date(user.lastSeen).toLocaleDateString()}
                                </div>
                              </div>
                            </div>

                            {/* User Actions */}
                            <div className="p-4">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleFollowUser(user.id, user.isFollowing)}
                                  className={`flex-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                                    user.isFollowing
                                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                      : 'bg-green-600 text-white hover:bg-green-700'
                                  }`}
                                >
                                  {user.isFollowing ? 'Following' : 'Follow'}
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedUser(user);
                                    setShowUserProfile(true);
                                  }}
                                  className="px-3 py-2 text-gray-400 hover:text-blue-600 transition-colors"
                                >
                                  <EyeIcon className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <UserIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
                      <p className="text-gray-600 mb-4">
                        Try adjusting your search criteria or filters.
                      </p>
                      <button
                        onClick={clearFilters}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* My Connections Tab */}
              {activeTab === 'connections' && (
                <div className="space-y-4">
                  {connections.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {connections.map((connection) => (
                        <div key={connection.id} className="bg-white border border-gray-200 rounded-lg shadow-sm">
                          <div className="p-4">
                            <div className="flex items-center space-x-3 mb-3">
                              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                                {connection.avatar ? (
                                  <img
                                    src={connection.avatar}
                                    alt={connection.name}
                                    className="w-12 h-12 rounded-full object-cover"
                                  />
                                ) : (
                                  <UserIcon className="h-6 w-6 text-gray-400" />
                                )}
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-gray-900">{connection.name}</h3>
                                <p className="text-sm text-gray-500">@{connection.username}</p>
                              </div>
                            </div>
                            
                            <div className="space-y-2 mb-3">
                              <div className="flex items-center text-sm text-gray-600">
                                <UserIcon className="h-4 w-4 mr-2" />
                                {connection.mutualConnections} mutual connections
                              </div>
                              <div className="flex items-center text-sm text-gray-600">
                                <ClockIcon className="h-4 w-4 mr-2" />
                                Last interaction: {new Date(connection.lastInteraction).toLocaleDateString()}
                              </div>
                              {connection.sharedInterests && connection.sharedInterests.length > 0 && (
                                <div className="flex items-center text-sm text-gray-600">
                                  <TagIcon className="h-4 w-4 mr-2" />
                                  Shared interests: {connection.sharedInterests.join(', ')}
                                </div>
                              )}
                            </div>
                            
                            <div className="flex space-x-2">
                              <button className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm">
                                Message
                              </button>
                              <button
                                onClick={() => handleFollowUser(connection.id, connection.isFollowing)}
                                className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors text-sm"
                              >
                                Unfollow
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <UserPlusIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No connections yet</h3>
                      <p className="text-gray-600 mb-4">
                        Start connecting with other readers to build your network!
                      </p>
                      <button
                        onClick={() => setActiveTab('discover')}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                      >
                        Discover Users
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Connection Requests Tab */}
              {activeTab === 'requests' && (
                <div className="space-y-4">
                  {requests.length > 0 ? (
                    <div className="space-y-4">
                      {requests.map((request) => (
                        <div key={request.id} className="bg-white border border-gray-200 rounded-lg p-4">
                          <div className="flex items-start space-x-3 mb-3">
                            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                              {request.fromUser.avatar ? (
                                <img
                                  src={request.fromUser.avatar}
                                  alt={request.fromUser.name}
                                  className="w-12 h-12 rounded-full object-cover"
                                />
                              ) : (
                                <UserIcon className="h-6 w-6 text-gray-400" />
                              )}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900">{request.fromUser.name}</h3>
                              <p className="text-sm text-gray-500">@{request.fromUser.username}</p>
                              {request.fromUser.bio && (
                                <p className="text-sm text-gray-600 mt-1">{request.fromUser.bio}</p>
                              )}
                              {request.message && (
                                <p className="text-sm text-gray-700 mt-2 italic">"{request.message}"</p>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleConnectionRequest(request.id, 'accept')}
                              className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 transition-colors text-sm"
                            >
                              Accept Request
                            </button>
                            <button
                              onClick={() => handleConnectionRequest(request.id, 'reject')}
                              className="flex-1 bg-red-600 text-white px-3 py-2 rounded-md hover:bg-red-700 transition-colors text-sm"
                            >
                              Reject Request
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <CheckCircleIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No pending requests</h3>
                      <p className="text-gray-600 mb-4">
                        You're all caught up with connection requests!
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* User Suggestions Tab */}
              {activeTab === 'suggestions' && (
                <div className="space-y-4">
                  {suggestions.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {suggestions.map((user) => (
                        <div key={user.id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                          <div className="p-4">
                            <div className="flex items-center space-x-3 mb-3">
                              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                                {user.avatar ? (
                                  <img
                                    src={user.avatar}
                                    alt={user.name}
                                    className="w-12 h-12 rounded-full object-cover"
                                  />
                                ) : (
                                  <UserIcon className="h-6 w-6 text-gray-400" />
                                )}
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-gray-900">{user.name}</h3>
                                <p className="text-sm text-gray-500">@{user.username}</p>
                              </div>
                            </div>
                            
                            {user.bio && (
                              <p className="text-gray-600 text-sm mb-3">{user.bio}</p>
                            )}
                            
                            <div className="flex items-center text-sm text-gray-500 mb-3">
                              <UserIcon className="h-4 w-4 mr-1" />
                              {user.mutualConnections} mutual connections
                            </div>
                            
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleFollowUser(user.id, user.isFollowing)}
                                className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 transition-colors text-sm"
                              >
                                Follow
                              </button>
                              <button className="px-3 py-2 text-gray-400 hover:text-gray-600 transition-colors">
                                <EyeIcon className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <StarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No suggestions available</h3>
                      <p className="text-gray-600 mb-4">
                        We'll suggest users based on your reading preferences and connections.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Pagination */}
          {showPagination && pagination && totalPages > 1 && activeTab === 'discover' && (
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
                            ? 'bg-green-600 text-white'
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

          {/* Results Summary */}
          {pagination && users.length > 0 && activeTab === 'discover' && (
            <div className="text-center text-sm text-gray-600">
              Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, pagination.total)} of {pagination.total} users
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserNetworking;

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Mail, Calendar, BookOpen, Star, Heart, Edit3, Save, X, Camera, Settings, BarChart3, History, Award } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import reviewService from '@/services/reviewService';
import favoriteService from '@/services/favoriteService';
import bookService from '@/services/bookService';
import { UserProfile, ProfileForm, Review, Favorite, Book } from '@/types';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Card from '@/components/common/Card';
import StarRating from '@/components/common/StarRating';
import { useToastActions } from '@/stores/toastStore';

const ProfilePage: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const { addToast } = useToastActions();
  const queryClient = useQueryClient();
  
  // State for profile editing
  const [isEditing, setIsEditing] = useState(false);
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    name: user?.name || '',
    email: user?.email || ''
  });
  
  // State for active tab
  const [activeTab, setActiveTab] = useState<'overview' | 'reviews' | 'favorites' | 'stats'>('overview');
  
  // Log component mount
  useEffect(() => {
    console.log('ProfilePage: Component mounted');
    console.log('ProfilePage: User authenticated:', !!user);
  }, [user]);
  
  // Fetch user reviews
  const { data: userReviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ['userReviews', user?.id],
    queryFn: () => user ? reviewService.getUserReviews(user.id, { limit: 50 }) : null,
    enabled: !!user
  });
  
  // Fetch user favorites
  const { data: userFavorites, isLoading: favoritesLoading } = useQuery({
    queryKey: ['userFavorites', user?.id],
    queryFn: () => user ? favoriteService.getUserFavorites(user.id, { limit: 50 }) : null,
    enabled: !!user
  });
  
  // Fetch books for favorites
  const { data: booksData } = useQuery({
    queryKey: ['books'],
    queryFn: () => bookService.getBooks(),
  });
  
  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: ProfileForm) => {
      console.log('ProfilePage: Updating profile with data:', profileData);
      // In a real app, this would call an API endpoint
      // For now, we'll simulate the update
      return new Promise<UserProfile>((resolve) => {
        setTimeout(() => {
          resolve({
            ...user!,
            ...profileData,
            reviewCount: userReviews?.data?.length || 0,
            averageRating: userReviews?.data?.length ? 
              userReviews.data.reduce((sum, r) => sum + r.rating, 0) / userReviews.data.length : 0,
            favoriteCount: userFavorites?.data?.length || 0
          });
        }, 1000);
      });
    },
    onSuccess: (updatedProfile) => {
      console.log('ProfilePage: Profile updated successfully:', updatedProfile);
      setUser(updatedProfile);
      setIsEditing(false);
      addToast({
        type: 'success',
        message: 'Profile updated successfully!',
        duration: 3000
      });
    },
    onError: (error: any) => {
      console.error('ProfilePage: Failed to update profile:', error);
      addToast({
        type: 'error',
        message: error.response?.data?.message || 'Failed to update profile',
        duration: 5000
      });
    }
  });
  
  // Handle profile form submission
  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('ProfilePage: Profile form submitted:', profileForm);
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      addToast({
        type: 'error',
        message: 'Please fill in all required fields',
        duration: 3000
      });
      return;
    }
    updateProfileMutation.mutate(profileForm);
  };
  
  // Handle profile form changes
  const handleProfileChange = (field: keyof ProfileForm, value: string) => {
    console.log('ProfilePage: Profile field changed:', field, value);
    setProfileForm(prev => ({ ...prev, [field]: value }));
  };
  
  // Cancel editing
  const handleCancelEdit = () => {
    console.log('ProfilePage: Profile editing cancelled');
    setProfileForm({
      name: user?.name || '',
      email: user?.email || ''
    });
    setIsEditing(false);
  };
  
  // Get book details by ID
  const getBookDetails = (bookId: string) => {
    if (!booksData?.data) return null;
    const book = booksData.data.find(b => b.id === bookId);
    return book;
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  // Calculate reading statistics
  const calculateStats = () => {
    const reviews = userReviews?.data || [];
    const favorites = userFavorites?.data || [];
    
    const totalBooks = new Set([...reviews.map(r => r.bookId), ...favorites.map(f => f.bookId)]).size;
    const averageRating = reviews.length > 0 ? 
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
    const topGenres = reviews.reduce((acc, review) => {
      const book = getBookDetails(review.bookId);
      if (book) {
        book.genres.forEach(genre => {
          acc[genre] = (acc[genre] || 0) + 1;
        });
      }
      return acc;
    }, {} as Record<string, number>);
    
    const favoriteGenres = Object.entries(topGenres)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([genre]) => genre);
    
    const stats = {
      totalBooks,
      averageRating,
      favoriteGenres,
      totalReviews: reviews.length,
      totalFavorites: favorites.length
    };
    
    console.log('ProfilePage: Calculated stats:', stats);
    return stats;
  };
  
  const stats = calculateStats();
  
  // Log data changes
  useEffect(() => {
    if (userReviews) {
      console.log('ProfilePage: User reviews loaded:', userReviews.data?.length, 'reviews');
    }
  }, [userReviews]);
  
  useEffect(() => {
    if (userFavorites) {
      console.log('ProfilePage: User favorites loaded:', userFavorites.data?.length, 'favorites');
    }
  }, [userFavorites]);
  
  useEffect(() => {
    if (booksData) {
      console.log('ProfilePage: Books data loaded:', booksData.data?.length, 'books');
    }
  }, [booksData]);
  
  // Log tab changes
  useEffect(() => {
    console.log('ProfilePage: Active tab changed to:', activeTab);
  }, [activeTab]);
  
  if (!user) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <Card className="p-8 text-center">
          <User className="w-16 h-16 mx-auto mb-4 text-neutral-400" />
          <h2 className="text-xl font-semibold text-neutral-700 mb-2">Please log in</h2>
          <p className="text-neutral-600">You need to be logged in to view your profile.</p>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-neutral-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Profile Header */}
        <Card className="p-8 mb-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Profile Picture */}
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <User className="w-16 h-16 text-white" />
                </div>
                <button className="absolute bottom-0 right-0 bg-white rounded-full p-2 shadow-lg hover:shadow-xl transition-shadow">
                  <Camera className="w-4 h-4 text-neutral-600" />
                </button>
              </div>
            </div>
            
            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-neutral-900 mb-2">
                    {user.name}
                  </h1>
                  <p className="text-lg text-neutral-600 mb-4">
                    Member since {formatDate(user.createdAt)}
                  </p>
                </div>
                
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <Button
                        onClick={() => handleProfileSubmit}
                        loading={updateProfileMutation.isPending}
                        className="flex items-center gap-2"
                      >
                        <Save className="w-4 h-4" />
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleCancelEdit}
                        className="flex items-center gap-2"
                      >
                        <X className="w-4 h-4" />
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit Profile
                    </Button>
                  )}
                </div>
              </div>
              
              {/* Profile Form or Display */}
              {isEditing ? (
                <form onSubmit={handleProfileSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Name
                      </label>
                      <Input
                        value={profileForm.name}
                        onChange={(value) => handleProfileChange('name', value)}
                        placeholder="Enter your name"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-neutral-700 mb-2">
                        Email
                      </label>
                      <Input
                        type="email"
                        value={profileForm.email}
                        onChange={(value) => handleProfileChange('email', value)}
                        placeholder="Enter your email"
                        required
                      />
                    </div>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-neutral-400" />
                    <span className="text-neutral-700">{user.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-neutral-400" />
                    <span className="text-neutral-700">{user.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-neutral-400" />
                    <span className="text-neutral-700">Joined {formatDate(user.createdAt)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Card>
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-neutral-200 mb-8">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'reviews', label: 'Reviews', icon: Star },
            { id: 'favorites', label: 'Favorites', icon: Heart },
            { id: 'stats', label: 'Statistics', icon: Award }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-3 border-b-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
        
        {/* Tab Content */}
        <div className="space-y-8">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="p-6 text-center">
                <BookOpen className="w-8 h-8 mx-auto mb-3 text-blue-600" />
                <div className="text-2xl font-bold text-neutral-900 mb-1">
                  {stats.totalBooks}
                </div>
                <div className="text-sm text-neutral-600">Books Read</div>
              </Card>
              
              <Card className="p-6 text-center">
                <Star className="w-8 h-8 mx-auto mb-3 text-yellow-500" />
                <div className="text-2xl font-bold text-neutral-900 mb-1">
                  {stats.averageRating.toFixed(1)}
                </div>
                <div className="text-sm text-neutral-600">Average Rating</div>
              </Card>
              
              <Card className="p-6 text-center">
                <Heart className="w-8 h-8 mx-auto mb-3 text-red-500" />
                <div className="text-2xl font-bold text-neutral-900 mb-1">
                  {stats.totalFavorites}
                </div>
                <div className="text-sm text-neutral-600">Favorites</div>
              </Card>
              
              <Card className="p-6 text-center">
                <Award className="w-8 h-8 mx-auto mb-3 text-purple-600" />
                <div className="text-2xl font-bold text-neutral-900 mb-1">
                  {stats.totalReviews}
                </div>
                <div className="text-sm text-neutral-600">Reviews Written</div>
              </Card>
            </div>
          )}
          
          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Your Reviews</h2>
              {reviewsLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
              ) : userReviews?.data && userReviews.data.length > 0 ? (
                <div className="space-y-4">
                  {userReviews.data.map((review) => {
                    const book = getBookDetails(review.bookId);
                    return (
                      <Card key={review.id} className="p-4">
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0">
                            <div className="w-12 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                              <BookOpen className="w-6 h-6 text-white" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-neutral-900 mb-2">
                              {book?.title || 'Unknown Book'}
                            </h3>
                            <div className="flex items-center gap-4 mb-2 text-sm text-neutral-600">
                              <div className="flex items-center gap-1">
                                <StarRating rating={review.rating} interactive={false} size="sm" />
                                <span>{review.rating}/5</span>
                              </div>
                              <span>{formatDate(review.createdAt)}</span>
                            </div>
                            <p className="text-neutral-700">{review.text}</p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <Star className="w-16 h-16 mx-auto mb-4 text-neutral-400" />
                  <h3 className="text-xl font-semibold text-neutral-700 mb-2">No Reviews Yet</h3>
                  <p className="text-neutral-600 mb-6">
                    Start sharing your thoughts about the books you've read!
                  </p>
                </Card>
              )}
            </div>
          )}
          
          {/* Favorites Tab */}
          {activeTab === 'favorites' && (
            <div>
              <h2 className="text-2xl font-bold text-neutral-900 mb-6">Your Favorites</h2>
              {favoritesLoading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                </div>
              ) : userFavorites?.data && userFavorites.data.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {userFavorites.data.map((favorite) => {
                    const book = getBookDetails(favorite.bookId);
                    return (
                      <Card key={favorite.id} className="p-4 hover:shadow-lg transition-shadow">
                        <div className="text-center">
                          <div className="w-20 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg mx-auto mb-3 flex items-center justify-center">
                            <BookOpen className="w-10 h-10 text-white" />
                          </div>
                          <h3 className="font-semibold text-neutral-900 mb-2 line-clamp-2">
                            {book?.title || 'Unknown Book'}
                          </h3>
                          <p className="text-sm text-neutral-600 mb-2">
                            by {book?.author || 'Unknown Author'}
                          </p>
                          <div className="flex items-center justify-center gap-1 mb-3">
                            <StarRating rating={book?.averageRating || 0} interactive={false} size="sm" />
                            <span className="text-sm text-neutral-600">
                              ({book?.reviewCount || 0} reviews)
                            </span>
                          </div>
                          <p className="text-xs text-neutral-500">
                            Added {formatDate(favorite.createdAt)}
                          </p>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <Heart className="w-16 h-16 mx-auto mb-4 text-neutral-400" />
                  <h3 className="text-xl font-semibold text-neutral-700 mb-2">No Favorites Yet</h3>
                  <p className="text-neutral-600 mb-6">
                    Start building your collection of favorite books!
                  </p>
                </Card>
              )}
            </div>
          )}
          
          {/* Statistics Tab */}
          {activeTab === 'stats' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Reading Progress */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-4">Reading Progress</h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Books Read</span>
                        <span>{stats.totalBooks}</span>
                      </div>
                      <div className="w-full bg-neutral-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min((stats.totalBooks / 100) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Reviews Written</span>
                        <span>{stats.totalReviews}</span>
                      </div>
                      <div className="w-full bg-neutral-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.min((stats.totalReviews / 50) * 100, 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </Card>
                
                {/* Favorite Genres */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold text-neutral-900 mb-4">Favorite Genres</h3>
                  {stats.favoriteGenres.length > 0 ? (
                    <div className="space-y-3">
                      {stats.favoriteGenres.map((genre, index) => (
                        <div key={genre} className="flex items-center justify-between">
                          <span className="text-neutral-700">{genre}</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-neutral-200 rounded-full h-2">
                              <div 
                                className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${100 - (index * 20)}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-neutral-500 w-8 text-right">
                              {100 - (index * 20)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-neutral-500 text-center py-4">
                      Start reading to discover your favorite genres!
                    </p>
                  )}
                </Card>
              </div>
              
              {/* Reading Timeline */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-neutral-900 mb-4">Reading Timeline</h3>
                <div className="space-y-4">
                  {userReviews?.data && userReviews.data.length > 0 ? (
                    userReviews.data
                      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                      .slice(0, 10)
                      .map((review, index) => {
                        const book = getBookDetails(review.bookId);
                        return (
                          <div key={review.id} className="flex items-center gap-4">
                            <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-xs font-medium text-blue-600">{index + 1}</span>
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-neutral-900">
                                {book?.title || 'Unknown Book'}
                              </h4>
                              <p className="text-sm text-neutral-600">
                                Reviewed on {formatDate(review.createdAt)} • {review.rating} stars
                              </p>
                            </div>
                          </div>
                        );
                      })
                  ) : (
                    <p className="text-neutral-500 text-center py-4">
                      No reading activity yet. Start your reading journey!
                    </p>
                  )}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;

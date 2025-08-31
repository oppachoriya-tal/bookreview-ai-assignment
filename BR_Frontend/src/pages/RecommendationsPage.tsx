import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, Star, Clock, BookOpen, Filter, Sparkles, Target, Zap, Heart, Eye, Calendar, Award } from 'lucide-react';
import recommendationService from '@/services/recommendationService';
import bookService from '@/services/bookService';
import { Recommendation, Book } from '@/types';
import Button from '@/components/common/Button';
import Card from '@/components/common/Card';
import StarRating from '@/components/common/StarRating';
import { useToastActions } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';

const RecommendationsPage: React.FC = () => {
  const { addToast } = useToastActions();
  const { user } = useAuthStore();
  
  // State for filters and view
  const [activeTab, setActiveTab] = useState<'personalized' | 'trending' | 'topRated' | 'newReleases'>('personalized');
  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [selectedPeriod, setSelectedPeriod] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'confidence' | 'rating' | 'recent'>('confidence');
  
  // Log component mount
  useEffect(() => {
    console.log('RecommendationsPage: Component mounted');
    console.log('RecommendationsPage: User authenticated:', !!user);
  }, [user]);
  
  // Fetch personalized recommendations
  const { data: personalizedRecs, isLoading: personalizedLoading } = useQuery({
    queryKey: ['personalizedRecommendations', user?.id],
    queryFn: () => recommendationService.getPersonalizedRecommendations(20),
    enabled: !!user
  });
  
  // Fetch trending books
  const { data: trendingBooks, isLoading: trendingLoading } = useQuery({
    queryKey: ['trendingBooks', selectedPeriod],
    queryFn: () => recommendationService.getTrendingBooks(selectedPeriod, 20),
  });
  
  // Fetch top rated books
  const { data: topRatedBooks, isLoading: topRatedLoading } = useQuery({
    queryKey: ['topRatedBooks'],
    queryFn: () => recommendationService.getTopRatedBooks(20),
  });
  
  // Fetch new releases
  const { data: newReleases, isLoading: newReleasesLoading } = useQuery({
    queryKey: ['newReleases'],
    queryFn: () => recommendationService.getNewReleases(20),
  });
  
  // Fetch books for genre filtering
  const { data: booksData } = useQuery({
    queryKey: ['books'],
    queryFn: () => bookService.getBooks(),
  });
  
  // Get available genres
  const getAvailableGenres = () => {
    if (!booksData?.data) return [];
    const genres = new Set<string>();
    booksData.data.forEach(book => {
      book.genres.forEach(genre => genres.add(genre));
    });
    const availableGenres = Array.from(genres).sort();
    console.log('RecommendationsPage: Available genres:', availableGenres);
    return availableGenres;
  };
  
  // Filter recommendations by genre
  const filterRecommendationsByGenre = (recommendations: Recommendation[]) => {
    if (!selectedGenre) return recommendations;
    const filtered = recommendations.filter(rec => rec.book.genres.includes(selectedGenre));
    console.log('RecommendationsPage: Filtered recommendations by genre:', selectedGenre, 'Count:', filtered.length);
    return filtered;
  };
  
  // Sort recommendations
  const sortRecommendations = (recommendations: Recommendation[]) => {
    console.log('RecommendationsPage: Sorting recommendations by:', sortBy);
    const sorted = [...recommendations];
    switch (sortBy) {
      case 'confidence':
        return sorted.sort((a, b) => b.confidence - a.confidence);
      case 'rating':
        return sorted.sort((a, b) => b.book.averageRating - a.book.averageRating);
      case 'recent':
        return sorted.sort((a, b) => new Date(b.book.createdAt).getTime() - new Date(a.book.createdAt).getTime());
      default:
        return sorted;
    }
  };
  
  // Get current data based on active tab
  const getCurrentData = () => {
    const data = (() => {
      switch (activeTab) {
        case 'personalized':
          return {
            data: personalizedRecs?.recommendations || [],
            loading: personalizedLoading,
            title: 'Personalized Recommendations',
            description: 'Books tailored just for you based on your reading preferences'
          };
        case 'trending':
          return {
            data: trendingBooks || [],
            loading: trendingLoading,
            title: 'Trending Books',
            description: `What's hot right now (${selectedPeriod})`
          };
        case 'topRated':
          return {
            data: topRatedBooks || [],
            loading: topRatedLoading,
            title: 'Top Rated Books',
            description: 'Highest rated books by our community'
          };
        case 'newReleases':
          return {
            data: newReleases || [],
            loading: newReleasesLoading,
            title: 'New Releases',
            description: 'Fresh books just added to our collection'
          };
        default:
          return { data: [], loading: false, title: '', description: '' };
      }
    })();
    
    console.log('RecommendationsPage: Current tab data:', activeTab, 'Count:', data.data.length);
    return data;
  };
  
  // Format confidence as percentage
  const formatConfidence = (confidence: number) => {
    return Math.round(confidence * 100);
  };
  
  // Get confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };
  
  // Get confidence label
  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  const currentData = getCurrentData();
  const availableGenres = getAvailableGenres();
  
  // Log data changes
  useEffect(() => {
    if (personalizedRecs) {
      console.log('RecommendationsPage: Personalized recommendations loaded:', personalizedRecs.recommendations?.length, 'recommendations');
    }
  }, [personalizedRecs]);
  
  useEffect(() => {
    if (trendingBooks) {
      console.log('RecommendationsPage: Trending books loaded:', trendingBooks.length, 'books');
    }
  }, [trendingBooks]);
  
  useEffect(() => {
    if (topRatedBooks) {
      console.log('RecommendationsPage: Top rated books loaded:', topRatedBooks.length, 'books');
    }
  }, [topRatedBooks]);
  
  useEffect(() => {
    if (newReleases) {
      console.log('RecommendationsPage: New releases loaded:', newReleases.length, 'books');
    }
  }, [newReleases]);
  
  useEffect(() => {
    if (booksData) {
      console.log('RecommendationsPage: Books data loaded:', booksData.data?.length, 'books');
    }
  }, [booksData]);
  
  // Log tab changes
  useEffect(() => {
    console.log('RecommendationsPage: Active tab changed to:', activeTab);
  }, [activeTab]);
  
  // Log period changes
  useEffect(() => {
    console.log('RecommendationsPage: Selected period changed to:', selectedPeriod);
  }, [selectedPeriod]);
  
  // Log sort changes
  useEffect(() => {
    console.log('RecommendationsPage: Sort method changed to:', sortBy);
  }, [sortBy]);
  
  // Log genre filter changes
  useEffect(() => {
    console.log('RecommendationsPage: Genre filter changed to:', selectedGenre);
  }, [selectedGenre]);
  
  // Handle errors
  if (personalizedLoading && trendingLoading && topRatedLoading && newReleasesLoading) {
    console.error('RecommendationsPage: All queries are loading, this might indicate an error');
    addToast({
      type: 'error',
      message: 'Failed to load recommendations. Please try again.',
      duration: 5000
    });
  }
  
  return (
    <div className="min-h-screen bg-neutral-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neutral-900 mb-4">
            Book Recommendations
          </h1>
          <p className="text-lg text-neutral-600">
            Discover your next favorite book with AI-powered recommendations
          </p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-neutral-200 mb-8">
          {[
            { id: 'personalized', label: 'Personalized', icon: Target, requiresAuth: true },
            { id: 'trending', label: 'Trending', icon: TrendingUp, requiresAuth: false },
            { id: 'topRated', label: 'Top Rated', icon: Star, requiresAuth: false },
            { id: 'newReleases', label: 'New Releases', icon: Clock, requiresAuth: false }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              disabled={tab.requiresAuth && !user}
              className={`flex items-center gap-2 px-6 py-3 border-b-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : tab.requiresAuth && !user
                  ? 'border-transparent text-neutral-400 cursor-not-allowed'
                  : 'border-transparent text-neutral-500 hover:text-neutral-700 hover:border-neutral-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.requiresAuth && !user && (
                <span className="text-xs bg-neutral-200 px-2 py-1 rounded-full">Login Required</span>
              )}
            </button>
          ))}
        </div>
        
        {/* Filters */}
        <Card className="p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Filters
              </Button>
              
              {activeTab === 'trending' && (
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-neutral-700">Period:</span>
                  <select
                    value={selectedPeriod}
                    onChange={(e) => setSelectedPeriod(e.target.value as any)}
                    className="px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              )}
            </div>
            
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-neutral-700">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="confidence">Confidence</option>
                <option value="rating">Rating</option>
                <option value="recent">Recent</option>
              </select>
            </div>
          </div>
          
          {/* Advanced Filters */}
          {showFilters && (
            <div className="border-t pt-6 mt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Genre Filter
                  </label>
                  <select
                    value={selectedGenre}
                    onChange={(e) => setSelectedGenre(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Genres</option>
                    {availableGenres.map((genre) => (
                      <option key={genre} value={genre}>
                        {genre}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="flex items-end">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedGenre('');
                      setSortBy('confidence');
                    }}
                    className="w-full"
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Card>
        
        {/* Content */}
        <div className="space-y-8">
          {/* Personalized Recommendations */}
          {activeTab === 'personalized' && !user && (
            <Card className="p-12 text-center">
              <Target className="w-16 h-16 mx-auto mb-4 text-neutral-400" />
              <h3 className="text-xl font-semibold text-neutral-700 mb-2">Login Required</h3>
              <p className="text-neutral-600 mb-6">
                Sign in to get personalized book recommendations based on your reading history and preferences.
              </p>
              <Button>
                Sign In to Get Recommendations
              </Button>
            </Card>
          )}
          
          {/* Loading State */}
          {currentData.loading && (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          )}
          
          {/* Recommendations Grid */}
          {!currentData.loading && currentData.data.length > 0 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-neutral-900 mb-2">
                  {currentData.title}
                </h2>
                <p className="text-neutral-600">{currentData.description}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(activeTab === 'personalized' ? 
                  sortRecommendations(filterRecommendationsByGenre(currentData.data as Recommendation[])) : 
                  currentData.data
                ).map((item, index) => {
                  const book = activeTab === 'personalized' ? (item as Recommendation).book : item as Book;
                  const confidence = activeTab === 'personalized' ? (item as Recommendation).confidence : undefined;
                  const reason = activeTab === 'personalized' ? (item as Recommendation).reason : undefined;
                  
                  return (
                    <Card key={book.id} className="p-6 hover:shadow-lg transition-shadow">
                      <div className="text-center mb-4">
                        <div className="w-24 h-32 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg mx-auto mb-3 flex items-center justify-center">
                          <BookOpen className="w-12 h-12 text-white" />
                        </div>
                        
                        {/* Confidence Badge for Personalized */}
                        {confidence !== undefined && (
                          <div className="inline-flex items-center gap-1 px-3 py-1 bg-neutral-100 rounded-full text-sm mb-3">
                            <Sparkles className={`w-4 h-4 ${getConfidenceColor(confidence)}`} />
                            <span className={`font-medium ${getConfidenceColor(confidence)}`}>
                              {getConfidenceLabel(confidence)} Match
                            </span>
                            <span className="text-neutral-500">
                              ({formatConfidence(confidence)}%)
                            </span>
                          </div>
                        )}
                        
                        <h3 className="text-lg font-semibold text-neutral-900 mb-2 line-clamp-2">
                          {book.title}
                        </h3>
                        
                        <p className="text-sm text-neutral-600 mb-3">
                          by {book.author}
                        </p>
                        
                        {/* Rating */}
                        <div className="flex items-center justify-center gap-2 mb-3">
                          <StarRating rating={book.averageRating} interactive={false} size="sm" />
                          <span className="text-sm text-neutral-600">
                            {book.averageRating.toFixed(1)} ({book.reviewCount} reviews)
                          </span>
                        </div>
                        
                        {/* Genres */}
                        <div className="flex flex-wrap justify-center gap-1 mb-3">
                          {book.genres.slice(0, 3).map((genre) => (
                            <span
                              key={genre}
                              className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                            >
                              {genre}
                            </span>
                          ))}
                        </div>
                        
                        {/* Reason for Recommendation */}
                        {reason && (
                          <div className="text-sm text-neutral-600 bg-yellow-50 p-3 rounded-lg mb-3">
                            <Zap className="w-4 h-4 inline mr-1 text-yellow-600" />
                            {reason}
                          </div>
                        )}
                        
                        {/* Book Details */}
                        <div className="text-xs text-neutral-500 space-y-1">
                          {book.publishedYear && (
                            <div className="flex items-center justify-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Published {book.publishedYear}
                            </div>
                          )}
                          <div className="flex items-center justify-center gap-1">
                            <Eye className="w-3 h-3" />
                            Added {formatDate(book.createdAt)}
                          </div>
                        </div>
                      </div>
                      
                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Button variant="primary" className="flex-1">
                          View Details
                        </Button>
                        <Button variant="outline" className="px-3">
                          <Heart className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
          
          {/* Empty State */}
          {!currentData.loading && currentData.data.length === 0 && (
            <Card className="p-12 text-center">
              <BookOpen className="w-16 h-16 mx-auto mb-4 text-neutral-400" />
              <h3 className="text-xl font-semibold text-neutral-700 mb-2">No Recommendations Found</h3>
              <p className="text-neutral-600 mb-6">
                {selectedGenre 
                  ? `No books found in the "${selectedGenre}" genre. Try a different genre or clear the filter.`
                  : 'No recommendations available at the moment. Check back later!'
                }
              </p>
              {selectedGenre && (
                <Button
                  variant="outline"
                  onClick={() => setSelectedGenre('')}
                >
                  Clear Genre Filter
                </Button>
              )}
            </Card>
          )}
          
          {/* Stats Summary */}
          {currentData.data.length > 0 && (
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">Recommendation Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600 mb-2">
                    {currentData.data.length}
                  </div>
                  <div className="text-sm text-neutral-600">Total Books</div>
                </div>
                
                {activeTab === 'personalized' && (
                  <>
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600 mb-2">
                        {Math.round(
                          (currentData.data as Recommendation[])
                            .reduce((sum, rec) => sum + rec.confidence, 0) / currentData.data.length * 100
                        )}%
                      </div>
                      <div className="text-sm text-neutral-600">Average Confidence</div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-3xl font-bold text-purple-600 mb-2">
                        {Math.round(
                          (currentData.data as Recommendation[])
                            .reduce((sum, rec) => sum + rec.book.averageRating, 0) / currentData.data.length * 10
                        ) / 10}
                      </div>
                      <div className="text-sm text-neutral-600">Average Rating</div>
                    </div>
                  </>
                )}
                
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-600 mb-2">
                    {availableGenres.length}
                  </div>
                  <div className="text-sm text-neutral-600">Available Genres</div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecommendationsPage;

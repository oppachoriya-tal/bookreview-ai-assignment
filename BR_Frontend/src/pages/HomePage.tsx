import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, TrendingUp, Star, Heart } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import bookService from '@/services/bookService';
import recommendationService from '@/services/recommendationService';
import BookCard from '@/components/book/BookCard';
import Button from '@/components/common/Button';
import Card from '@/components/common/Card';

const HomePage: React.FC = () => {
  // Fetch featured books
  const { data: topRatedBooks, isLoading: topRatedLoading } = useQuery({
    queryKey: ['topRatedBooks'],
    queryFn: () => bookService.getTopRatedBooks(6),
  });

  // Fetch recent books
  const { data: recentBooks, isLoading: recentLoading } = useQuery({
    queryKey: ['recentBooks'],
    queryFn: () => bookService.getRecentBooks(6),
  });

  // Fetch recommendations
  const { data: recommendations, isLoading: recommendationsLoading } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => recommendationService.getPersonalizedRecommendations(6),
    enabled: false, // Only fetch if user is authenticated
  });

  const features = [
    {
      icon: BookOpen,
      title: 'Discover Books',
      description: 'Explore thousands of books across all genres and find your next favorite read.',
    },
    {
      icon: Star,
      title: 'Write Reviews',
      description: 'Share your thoughts and help others discover great books through your reviews.',
    },
    {
      icon: Heart,
      title: 'Build Your Library',
      description: 'Save your favorite books and create personalized reading lists.',
    },
    {
      icon: TrendingUp,
      title: 'Get Recommendations',
      description: 'Receive AI-powered book suggestions based on your reading preferences.',
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 to-primary-800 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Discover Your Next
            <span className="block text-secondary-300">Great Read</span>
          </h1>
          <p className="text-xl md:text-2xl mb-8 text-primary-100 max-w-3xl mx-auto">
            Join our community of book lovers. Read reviews, share your thoughts, and get personalized recommendations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/books">
              <Button variant="secondary" size="lg">
                Browse Books
              </Button>
            </Link>
            <Link to="/auth/register">
              <Button variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-primary-600">
                Join Now
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-neutral-900 mb-12">
            Why Choose BookReview?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-8 h-8 text-primary-600" />
                </div>
                <h3 className="text-xl font-semibold text-neutral-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-neutral-600">
                  {feature.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Top Rated Books Section */}
      <section className="py-16 bg-neutral-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-neutral-900">
              Top Rated Books
            </h2>
            <Link to="/books?sortBy=rating&sortOrder=desc">
              <Button variant="outline">
                View All
              </Button>
            </Link>
          </div>
          
          {topRatedLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="aspect-[3/4] bg-neutral-200 rounded-lg mb-4"></div>
                  <div className="h-4 bg-neutral-200 rounded mb-2"></div>
                  <div className="h-3 bg-neutral-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              {topRatedBooks?.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onClick={() => window.location.href = `/books/${book.id}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Books Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-neutral-900">
              Recently Added
            </h2>
            <Link to="/books?sortBy=createdAt&sortOrder=desc">
              <Button variant="outline">
                View All
              </Button>
            </Link>
          </div>
          
          {recentLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="animate-pulse">
                  <div className="aspect-[3/4] bg-neutral-200 rounded-lg mb-4"></div>
                  <div className="h-4 bg-neutral-200 rounded mb-2"></div>
                  <div className="h-3 bg-neutral-200 rounded w-2/3"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
              {recentBooks?.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  onClick={() => window.location.href = `/books/${book.id}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-neutral-900 mb-4">
            Ready to Start Your Reading Journey?
          </h2>
          <p className="text-xl text-neutral-600 mb-8">
            Join thousands of readers who are already discovering amazing books and sharing their thoughts.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth/register">
              <Button variant="primary" size="lg">
                Get Started Today
              </Button>
            </Link>
            <Link to="/books">
              <Button variant="outline" size="lg">
                Explore Books
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;

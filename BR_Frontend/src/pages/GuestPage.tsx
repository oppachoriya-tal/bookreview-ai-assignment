import React from 'react';
import { Link } from 'react-router-dom';
import { 
  BookOpen, 
  Star, 
  Heart, 
  TrendingUp, 
  Users, 
  Zap, 
  Globe,
  BookMarked,
  MessageSquare,
  Award,
  CheckCircle,
  ArrowRight,
  Play
} from 'lucide-react';

const GuestPage: React.FC = () => {
  const features = [
    {
      icon: BookOpen,
      title: 'Discover Amazing Books',
      description: 'Explore thousands of books across all genres with detailed information, covers, and descriptions.',
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: Star,
      title: 'Smart Rating System',
      description: 'Rate books on a 1-5 scale and see aggregated ratings from the community.',
      color: 'from-yellow-500 to-yellow-600'
    },
    {
      icon: MessageSquare,
      title: 'Write & Read Reviews',
      description: 'Share your thoughts, read others\' opinions, and help fellow readers make informed decisions.',
      color: 'from-green-500 to-green-600'
    },
    {
      icon: TrendingUp,
      title: 'AI-Powered Recommendations',
      description: 'Get personalized book suggestions based on your reading preferences and history.',
      color: 'from-purple-500 to-purple-600'
    },
    {
      icon: Heart,
      title: 'Personal Library',
      description: 'Save your favorite books, create reading lists, and track your reading journey.',
      color: 'from-pink-500 to-pink-600'
    },
    {
      icon: Users,
      title: 'Community of Readers',
      description: 'Connect with fellow book lovers, share insights, and discover new perspectives.',
      color: 'from-indigo-500 to-indigo-600'
    }
  ];

  const benefits = [
    'Find your next favorite book with confidence',
    'Save time by reading authentic reviews from real readers',
    'Discover hidden gems and new authors',
    'Track your reading progress and build a personal library',
    'Get personalized recommendations that match your taste',
    'Join a community of passionate readers'
  ];

  const targetUsers = [
    {
      title: 'Avid Readers',
      description: 'Book enthusiasts who want to discover new titles and share their thoughts',
      icon: BookOpen
    },
    {
      title: 'Casual Readers',
      description: 'People looking for their next great read with community guidance',
      icon: Heart
    },
    {
      title: 'Book Clubs',
      description: 'Groups wanting to discuss books and find new material for meetings',
      icon: Users
    },
    {
      title: 'Students & Researchers',
      description: 'Academic users seeking comprehensive book information and reviews',
      icon: BookMarked
    }
  ];

  const stats = [
    { number: '10K+', label: 'Books Available' },
    { number: '50K+', label: 'Reviews Written' },
    { number: '25K+', label: 'Active Users' },
    { number: '4.8', label: 'Average Rating' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white py-24">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-8">
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 mb-6">
              <BookOpen className="w-5 h-5 mr-2" />
              <span className="text-sm font-medium">Book Review Platform</span>
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">
            Discover Your Next
            <span className="block text-secondary-300 bg-gradient-to-r from-secondary-300 to-secondary-400 bg-clip-text text-transparent">
              Great Read
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl mb-12 text-primary-100 max-w-4xl mx-auto leading-relaxed">
            Join thousands of readers who trust our community-driven platform to find amazing books, 
            share honest reviews, and get AI-powered recommendations tailored to your taste.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-16">
            <Link to="/auth/register" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-900 px-8 py-4 text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105">
              <Play className="w-5 h-5 mr-2" />
              Start Reading Journey
            </Link>
            <Link to="/books" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 border-2 border-white text-white hover:bg-white hover:text-primary-600 px-8 py-4 text-lg transform hover:scale-105">
              Browse Books
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-secondary-300 mb-2">
                  {stat.number}
                </div>
                <div className="text-primary-200 text-sm md:text-base">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-6">
              Why Choose BookReview?
            </h2>
            <p className="text-xl text-neutral-600 max-w-3xl mx-auto">
              Our platform combines the wisdom of the crowd with cutting-edge AI technology 
              to deliver the best book discovery experience.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="group relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transform hover:-translate-y-2 transition-all duration-300 border border-neutral-100">
                  <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <feature.icon className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-neutral-900 mb-4 text-center">
                    {feature.title}
                  </h3>
                  <p className="text-neutral-600 text-center leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Should Use Section */}
      <section className="py-24 bg-gradient-to-br from-neutral-50 to-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-6">
              Who Should Use BookReview?
            </h2>
            <p className="text-xl text-neutral-600 max-w-3xl mx-auto">
              Whether you're a bookworm or just getting started, our platform is designed 
              for anyone who loves to read and discover new stories.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {targetUsers.map((user, index) => (
              <div key={index} className="text-center group">
                <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:bg-primary-200 transition-colors duration-300">
                  <user.icon className="w-10 h-10 text-primary-600" />
                </div>
                <h3 className="text-xl font-bold text-neutral-900 mb-3">
                  {user.title}
                </h3>
                <p className="text-neutral-600 leading-relaxed">
                  {user.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-8">
                Transform Your Reading Experience
              </h2>
              <p className="text-xl text-neutral-600 mb-8 leading-relaxed">
                Stop guessing what to read next. Our platform provides you with the tools, 
                community, and intelligence to make every reading choice count.
              </p>
              
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start">
                    <CheckCircle className="w-6 h-6 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                    <span className="text-neutral-700 text-lg">{benefit}</span>
                  </div>
                ))}
              </div>
              
              <div className="mt-8">
                <Link to="/auth/register" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 bg-primary-600 hover:bg-primary-700 text-white px-8 py-4 text-lg">
                  Get Started Free
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </div>
            </div>
            
            <div className="relative">
              <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-3xl p-8 text-white shadow-2xl">
                <div className="text-center">
                  <Award className="w-16 h-16 mx-auto mb-6 text-secondary-300" />
                  <h3 className="text-2xl font-bold mb-4">Join the Community</h3>
                  <p className="text-primary-100 mb-6">
                    Connect with fellow readers, share your passion for books, and discover 
                    new perspectives from around the world.
                  </p>
                  <div className="flex items-center justify-center space-x-4 text-sm">
                    <div className="flex items-center">
                      <Users className="w-4 h-4 mr-2" />
                      <span>25K+ Members</span>
                    </div>
                    <div className="flex items-center">
                      <Globe className="w-4 h-4 mr-2" />
                      <span>150+ Countries</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-24 bg-gradient-to-br from-neutral-50 to-neutral-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-6">
              How BookReview Works
            </h2>
            <p className="text-xl text-neutral-600 max-w-3xl mx-auto">
              Getting started is simple. Follow these easy steps to begin your reading journey.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-2xl font-bold">1</span>
              </div>
              <h3 className="text-xl font-bold text-neutral-900 mb-3">
                Create Your Account
              </h3>
              <p className="text-neutral-600 leading-relaxed">
                Sign up for free in seconds. No credit card required, just your love for books.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-2xl font-bold">2</span>
              </div>
              <h3 className="text-xl font-bold text-neutral-900 mb-3">
                Explore & Review
              </h3>
              <p className="text-neutral-600 leading-relaxed">
                Browse our extensive library, read reviews, and share your own thoughts on books you've read.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-2xl font-bold">3</span>
              </div>
              <h3 className="text-xl font-bold text-neutral-900 mb-3">
                Get Recommendations
              </h3>
              <p className="text-neutral-600 leading-relaxed">
                Receive AI-powered suggestions based on your reading history and preferences.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-br from-primary-600 to-primary-800 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Ready to Start Your Reading Journey?
          </h2>
          <p className="text-xl md:text-2xl mb-12 text-primary-100 max-w-3xl mx-auto">
            Join thousands of readers who are already discovering amazing books, 
            sharing their thoughts, and building their personal libraries.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Link to="/auth/register" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-900 px-10 py-4 text-lg shadow-2xl hover:shadow-3xl transform hover:scale-105">
              <Zap className="w-5 h-5 mr-2" />
              Create Free Account
            </Link>
            <Link to="/books" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 border-2 border-white text-white hover:bg-white hover:text-primary-600 px-10 py-4 text-lg transform hover:scale-105">
              Explore Books
            </Link>
          </div>
          
          <p className="mt-8 text-primary-200 text-sm">
            No credit card required • Free forever • Join in seconds
          </p>
        </div>
      </section>

      {/* App Features Deep Dive */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-neutral-900 mb-6">
              Everything You Need to Love Reading
            </h2>
            <p className="text-xl text-neutral-600 max-w-3xl mx-auto">
              Our comprehensive platform provides all the tools and features you need to enhance your reading experience.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-neutral-900 mb-2">Extensive Book Database</h3>
                  <p className="text-neutral-600">Access thousands of books across all genres, from classics to contemporary bestsellers.</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Star className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-neutral-900 mb-2">Intelligent Rating System</h3>
                  <p className="text-neutral-600">Our smart rating aggregation helps you find quality books based on community feedback.</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-neutral-900 mb-2">AI-Powered Insights</h3>
                  <p className="text-neutral-600">Get personalized recommendations powered by advanced AI that learns your preferences.</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-3xl p-8">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-neutral-900 mb-4">Why Readers Choose Us</h3>
                <div className="space-y-4 text-left">
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                    <span className="text-neutral-700">Authentic reviews from real readers</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                    <span className="text-neutral-700">Advanced search and filtering</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                    <span className="text-neutral-700">Personal reading lists and favorites</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                    <span className="text-neutral-700">Mobile-friendly responsive design</span>
                  </div>
                  <div className="flex items-center">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3" />
                    <span className="text-neutral-700">Active community discussions</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-16 bg-neutral-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="text-2xl font-bold mb-4">
            Questions? We're Here to Help
          </h3>
          <p className="text-neutral-400 mb-8">
            Our support team is ready to assist you with any questions about the platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth/login" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 border border-white text-white hover:bg-white hover:text-neutral-900 px-6 py-3 text-base">
              Sign In
            </Link>
            <Link to="/books" className="inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-900 px-6 py-3 text-base">
              Browse Books
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default GuestPage;

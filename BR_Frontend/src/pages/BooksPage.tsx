import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import bookService from '@/services/bookService';
import BookCard from '@/components/book/BookCard';
import Button from '@/components/common/Button';
import Card from '@/components/common/Card';
import { useToastActions } from '@/stores/toastStore';

const BooksPage: React.FC = () => {
  const { addToast } = useToastActions();

  // Fetch books
  const { data: booksData, isLoading, error, refetch } = useQuery({
    queryKey: ['books'],
    queryFn: () => bookService.getBooks(),
  });

  if (error) {
    addToast({
      type: 'error',
      message: 'Failed to load books. Please try again.',
      duration: 5000
    });
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neutral-900 mb-4">
            Discover Books
          </h1>
          <p className="text-lg text-neutral-600">
            Explore our vast collection of books across all genres and authors
          </p>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <Card className="p-8 text-center">
            <div className="text-red-600 mb-4">
              <BookOpen className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Failed to Load Books</h3>
              <p className="text-neutral-600">
                There was an error loading the books. Please try again.
              </p>
            </div>
            <Button onClick={() => refetch()}>
              Try Again
            </Button>
          </Card>
        )}

        {/* Books Grid */}
        {booksData && booksData.data && booksData.data.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {booksData.data.map((book) => (
              <BookCard
                key={book.id}
                book={book}
              />
            ))}
          </div>
        )}

        {/* No Results */}
        {booksData && (!booksData.data || booksData.data.length === 0) && (
          <Card className="p-12 text-center">
            <div className="text-neutral-500">
              <BookOpen className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Books Found</h3>
              <p className="text-neutral-600 mb-6">
                No books are currently available.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BooksPage;

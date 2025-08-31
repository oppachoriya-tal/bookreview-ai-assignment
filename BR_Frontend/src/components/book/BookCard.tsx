import React from 'react';
import { Book } from '@/types';
import { Heart, Eye } from 'lucide-react';
import Card from '@/components/common/Card';
import StarRating from '@/components/common/StarRating';

interface BookCardProps {
  book: Book;
  isFavorite?: boolean;
  onFavoriteToggle?: (bookId: string) => void;
  onClick?: () => void;
  showActions?: boolean;
  className?: string;
}

const BookCard: React.FC<BookCardProps> = ({
  book,
  isFavorite = false,
  onFavoriteToggle,
  onClick,
  showActions = true,
  className = '',
}) => {
  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onFavoriteToggle) {
      onFavoriteToggle(book.id);
    }
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick();
    }
  };

  return (
    <Card
      className={`group ${className}`}
      onClick={handleCardClick}
      hoverable={!!onClick}
    >
      <div className="relative">
        {/* Book Cover */}
        <div className="aspect-[3/4] bg-neutral-200 rounded-lg overflow-hidden mb-4">
          {book.coverImageUrl ? (
            <img
              src={book.coverImageUrl}
              alt={`Cover of ${book.title}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-neutral-300">
              <span className="text-neutral-500 text-sm font-medium">
                No Cover
              </span>
            </div>
          )}
        </div>

        {/* Favorite Button */}
        {showActions && onFavoriteToggle && (
          <button
            onClick={handleFavoriteClick}
            className={`
              absolute top-2 right-2 p-2 rounded-full transition-all duration-200
              ${isFavorite 
                ? 'bg-secondary-500 text-white shadow-lg' 
                : 'bg-white/80 text-neutral-600 hover:bg-white hover:shadow-md'
              }
            `}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart 
              className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} 
            />
          </button>
        )}

        {/* View Details Button */}
        {showActions && onClick && (
          <button
            onClick={handleCardClick}
            className="absolute top-2 left-2 p-2 rounded-full bg-white/80 text-neutral-600 hover:bg-white hover:shadow-md transition-all duration-200 opacity-0 group-hover:opacity-100"
            aria-label="View book details"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Book Information */}
      <div className="space-y-2">
        <h3 className="font-semibold text-neutral-900 line-clamp-2 group-hover:text-primary-600 transition-colors duration-200">
          {book.title}
        </h3>
        
        <p className="text-sm text-neutral-600 line-clamp-1">
          by {book.author}
        </p>

        {/* Rating */}
        <div className="flex items-center gap-2">
          <StarRating rating={book.averageRating} size="sm" />
          <span className="text-sm text-neutral-500">
            ({book.reviewCount} reviews)
          </span>
        </div>

        {/* Genres */}
        {book.genres && book.genres.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {book.genres.slice(0, 2).map((genre) => (
              <span
                key={genre}
                className="inline-block px-2 py-1 text-xs bg-neutral-100 text-neutral-700 rounded-full"
              >
                {genre}
              </span>
            ))}
            {book.genres.length > 2 && (
              <span className="text-xs text-neutral-500">
                +{book.genres.length - 2} more
              </span>
            )}
          </div>
        )}

        {/* Publication Year */}
        {book.publishedYear && (
          <p className="text-sm text-neutral-500">
            Published {book.publishedYear}
          </p>
        )}
      </div>
    </Card>
  );
};

export default BookCard;

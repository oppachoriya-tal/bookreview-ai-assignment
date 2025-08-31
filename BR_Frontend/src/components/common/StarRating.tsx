import React from 'react';
import { Star, StarHalf } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  className?: string;
}

const StarRating: React.FC<StarRatingProps> = ({
  rating,
  size = 'md',
  showValue = false,
  interactive = false,
  onRatingChange,
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };

  const renderStar = (index: number) => {
    const starValue = index + 1;
    const isHalfStar = rating >= starValue - 0.5 && rating < starValue;
    const isFullStar = rating >= starValue;
    
    let starColor = 'text-neutral-300';
    if (isFullStar) {
      starColor = 'text-warning-500';
    } else if (isHalfStar) {
      starColor = 'text-warning-500';
    }

    const handleClick = () => {
      if (interactive && onRatingChange) {
        onRatingChange(starValue);
      }
    };

    const handleMouseEnter = () => {
      if (interactive) {
        // Add hover effect logic here if needed
      }
    };

    if (isHalfStar) {
      return (
        <StarHalf
          key={index}
          data-testid="star-icon"
          className={`${sizeClasses[size]} ${starColor} ${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''}`}
          onClick={handleClick}
          onMouseEnter={handleMouseEnter}
          fill="currentColor"
        />
      );
    }

    return (
      <Star
        key={index}
        data-testid="star-icon"
        className={`${sizeClasses[size]} ${starColor} ${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : ''}`}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        fill={isFullStar ? 'currentColor' : 'none'}
      />
    );
  };

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="flex items-center">
        {Array.from({ length: 5 }, (_, index) => renderStar(index))}
      </div>
      {showValue && (
        <span className={`ml-2 font-medium text-neutral-700 ${textSizeClasses[size]}`}>
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
};

export default StarRating;

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import StarRating from '../StarRating';

describe('StarRating Component', () => {
  it('renders 5 stars by default', () => {
    render(<StarRating rating={3.5} />);
    
    const stars = screen.getAllByTestId('star-icon');
    expect(stars).toHaveLength(5);
  });

  it('displays correct rating with half stars', () => {
    render(<StarRating rating={3.5} />);
    
    const stars = screen.getAllByTestId('star-icon');
    expect(stars[0]).toHaveClass('text-warning-500'); // Full star
    expect(stars[1]).toHaveClass('text-warning-500'); // Full star
    expect(stars[2]).toHaveClass('text-warning-500'); // Full star
    expect(stars[3]).toHaveClass('text-warning-500'); // Half star
    expect(stars[4]).toHaveClass('text-neutral-300'); // Empty star
  });

  it('applies correct size classes', () => {
    const { rerender } = render(<StarRating rating={3} size="sm" />);
    let stars = screen.getAllByTestId('star-icon');
    expect(stars[0]).toHaveClass('w-4', 'h-4');

    rerender(<StarRating rating={3} size="md" />);
    stars = screen.getAllByTestId('star-icon');
    expect(stars[0]).toHaveClass('w-5', 'h-5');

    rerender(<StarRating rating={3} size="lg" />);
    stars = screen.getAllByTestId('star-icon');
    expect(stars[0]).toHaveClass('w-6', 'h-6');
  });

  it('shows rating value when showValue is true', () => {
    render(<StarRating rating={4.2} showValue={true} />);
    
    expect(screen.getByText('4.2')).toBeInTheDocument();
  });

  it('does not show rating value when showValue is false', () => {
    render(<StarRating rating={4.2} showValue={false} />);
    
    expect(screen.queryByText('4.2')).not.toBeInTheDocument();
  });

  it('calls onRatingChange when star is clicked and interactive is true', () => {
    const handleRatingChange = jest.fn();
    
    render(
      <StarRating 
        rating={3} 
        interactive={true} 
        onRatingChange={handleRatingChange} 
      />
    );
    
    const stars = screen.getAllByTestId('star-icon');
    fireEvent.click(stars[4]); // Click 5th star
    
    expect(handleRatingChange).toHaveBeenCalledWith(5);
  });

  it('does not call onRatingChange when interactive is false', () => {
    const handleRatingChange = jest.fn();
    
    render(
      <StarRating 
        rating={3} 
        interactive={false} 
        onRatingChange={handleRatingChange} 
      />
    );
    
    const stars = screen.getAllByTestId('star-icon');
    fireEvent.click(stars[4]);
    
    expect(handleRatingChange).not.toHaveBeenCalled();
  });

  it('applies custom className', () => {
    render(<StarRating rating={3} className="custom-class" />);
    
    // The className is applied to the outermost div that contains all stars
    const stars = screen.getAllByTestId('star-icon');
    const container = stars[0].closest('div')?.parentElement;
    expect(container).toHaveClass('custom-class');
  });

  it('handles edge case ratings correctly', () => {
    const { rerender } = render(<StarRating rating={0} />);
    let stars = screen.getAllByTestId('star-icon');
    stars.forEach(star => {
      expect(star).toHaveClass('text-neutral-300');
    });

    rerender(<StarRating rating={5} />);
    stars = screen.getAllByTestId('star-icon');
    stars.forEach(star => {
      expect(star).toHaveClass('text-warning-500');
    });
  });

  it('handles decimal ratings correctly', () => {
    render(<StarRating rating={2.7} />);
    
    const stars = screen.getAllByTestId('star-icon');
    expect(stars[0]).toHaveClass('text-warning-500'); // Full star
    expect(stars[1]).toHaveClass('text-warning-500'); // Full star
    expect(stars[2]).toHaveClass('text-warning-500'); // Full star (2.7 rounds to 3)
    expect(stars[3]).toHaveClass('text-neutral-300'); // Empty star
    expect(stars[4]).toHaveClass('text-neutral-300'); // Empty star
  });

  it('applies hover effects when interactive', () => {
    render(
      <StarRating 
        rating={3} 
        interactive={true} 
        onRatingChange={jest.fn()} 
      />
    );
    
    const stars = screen.getAllByTestId('star-icon');
    stars.forEach(star => {
      expect(star).toHaveClass('cursor-pointer', 'hover:scale-110', 'transition-transform');
    });
  });

  it('does not apply hover effects when not interactive', () => {
    render(<StarRating rating={3} interactive={false} />);
    
    const stars = screen.getAllByTestId('star-icon');
    stars.forEach(star => {
      expect(star).not.toHaveClass('cursor-pointer', 'hover:scale-110');
    });
  });
});

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Card from '../Card';

describe('Card Component', () => {
  it('renders children correctly', () => {
    render(
      <Card>
        <div data-testid="card-content">Card content</div>
      </Card>
    );
    
    expect(screen.getByTestId('card-content')).toBeInTheDocument();
    expect(screen.getByText('Card content')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(<Card className="custom-class">Content</Card>);
    
    const card = screen.getByText('Content').closest('div');
    expect(card).toHaveClass('custom-class');
  });

  it('applies default card classes', () => {
    render(<Card>Content</Card>);
    
    const card = screen.getByText('Content').closest('div');
    expect(card).toHaveClass('bg-white', 'rounded-lg', 'border', 'border-neutral-200', 'shadow-sm', 'p-6');
  });

  it('applies hoverable classes when hoverable is true', () => {
    render(<Card hoverable>Content</Card>);
    
    const card = screen.getByText('Content').closest('div');
    expect(card).toHaveClass('hover:shadow-lg');
    expect(card).toHaveClass('transition-shadow');
    expect(card).toHaveClass('duration-200');
  });

  it('calls onClick when card is clicked', () => {
    const handleClick = jest.fn();
    
    render(
      <Card onClick={handleClick}>
        <div>Content</div>
      </Card>
    );
    
    const card = screen.getByText('Content').closest('div');
    fireEvent.click(card!);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when no onClick handler is provided', () => {
    render(
      <Card>
        <div>Content</div>
      </Card>
    );
    
    const card = screen.getByText('Content').closest('div');
    expect(() => fireEvent.click(card!)).not.toThrow();
  });

  it('renders with complex content', () => {
    render(
      <Card>
        <h2>Title</h2>
        <p>Description</p>
        <button>Action</button>
      </Card>
    );
    
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Description')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('combines multiple props correctly', () => {
    const mockOnClick = jest.fn();
    render(
      <Card 
        className="test-class" 
        hoverable 
        onClick={mockOnClick}
      >
        Content
      </Card>
    );
    
    const card = screen.getByText('Content').closest('div');
    expect(card).toHaveClass('test-class');
    expect(card).toHaveClass('hover:shadow-lg');
    
    fireEvent.click(card!);
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });
});

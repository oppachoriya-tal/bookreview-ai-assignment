import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Toast } from '../Toast';

describe('Toast Component', () => {
  const mockToast = {
    id: '1',
    type: 'success' as const,
    message: 'Test message',
    duration: 5000
  };

  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders toast message correctly', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} />);
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('applies correct type classes for success toast', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('bg-success-50', 'border-success-200', 'text-success-800');
  });

  it('applies correct type classes for error toast', () => {
    const errorToast = { ...mockToast, type: 'error' as const };
    render(<Toast toast={errorToast} onClose={mockOnClose} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('bg-error-50', 'border-error-200', 'text-error-800');
  });

  it('applies correct type classes for warning toast', () => {
    const warningToast = { ...mockToast, type: 'warning' as const };
    render(<Toast toast={warningToast} onClose={mockOnClose} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('bg-warning-50', 'border-warning-200', 'text-warning-800');
  });

  it('applies correct type classes for info toast', () => {
    const infoToast = { ...mockToast, type: 'info' as const };
    render(<Toast toast={infoToast} onClose={mockOnClose} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('bg-primary-50', 'border-primary-200', 'text-primary-800');
  });

  it('calls onClose when close button is clicked', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} />);
    
    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);
    
    expect(mockOnClose).toHaveBeenCalledWith('1');
  });

  it('renders close button with correct accessibility attributes', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} />);
    
    const closeButton = screen.getByRole('button', { name: /close/i });
    expect(closeButton).toHaveAttribute('aria-label', 'Close toast');
  });

  it('applies correct icon for success toast', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} />);
    
    const icon = screen.getByTestId('toast-icon');
    expect(icon).toHaveClass('text-success-500');
  });

  it('applies correct icon for error toast', () => {
    const errorToast = { ...mockToast, type: 'error' as const };
    render(<Toast toast={errorToast} onClose={mockOnClose} />);
    
    const icon = screen.getByTestId('toast-icon');
    expect(icon).toHaveClass('text-error-500');
  });

  it('applies correct icon for warning toast', () => {
    const warningToast = { ...mockToast, type: 'warning' as const };
    render(<Toast toast={warningToast} onClose={mockOnClose} />);
    
    const icon = screen.getByTestId('toast-icon');
    expect(icon).toHaveClass('text-warning-500');
  });

  it('applies correct icon for info toast', () => {
    const infoToast = { ...mockToast, type: 'info' as const };
    render(<Toast toast={infoToast} onClose={mockOnClose} />);
    
    const icon = screen.getByTestId('toast-icon');
    expect(icon).toHaveClass('text-primary-500');
  });

  it('renders with long message text', () => {
    const longMessageToast = { 
      ...mockToast, 
      message: 'This is a very long message that should wrap properly and still be readable in the toast component' 
    };
    render(<Toast toast={longMessageToast} onClose={mockOnClose} />);
    
    expect(screen.getByText(longMessageToast.message)).toBeInTheDocument();
  });

  it('handles toast without duration', () => {
    const noDurationToast = { ...mockToast };
    delete noDurationToast.duration;
    
    render(<Toast toast={noDurationToast} onClose={mockOnClose} />);
    
    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('applies correct base classes', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass(
      'relative',
      'p-4',
      'rounded-lg',
      'border',
      'shadow-lg'
    );
  });

  it('renders with custom className', () => {
    render(<Toast toast={mockToast} onClose={mockOnClose} className="custom-class" />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('custom-class');
  });
});

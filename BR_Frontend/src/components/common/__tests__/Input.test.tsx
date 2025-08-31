import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Input from '../Input';

describe('Input Component', () => {
  it('renders with label', () => {
    render(<Input label="Email" value="" onChange={() => {}} />);
    
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
  });

  it('renders with required indicator', () => {
    render(<Input label="Email" required value="" onChange={() => {}} />);
    
    const requiredIndicator = screen.getByText('*');
    expect(requiredIndicator).toBeInTheDocument();
    expect(requiredIndicator).toHaveClass('text-error-600');
  });

  it('shows error message', () => {
    const errorMessage = 'This field is required';
    render(<Input label="Email" error={errorMessage} value="" onChange={() => {}} />);
    
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toHaveClass('text-error-600');
  });

  it('handles value changes', () => {
    const handleChange = jest.fn();
    render(<Input label="Email" value="" onChange={handleChange} />);
    
    const input = screen.getByLabelText(/email/i);
    fireEvent.change(input, { target: { value: 'test@example.com' } });
    
    expect(handleChange).toHaveBeenCalledWith('test@example.com');
  });

  it('renders with placeholder', () => {
    const placeholder = 'Enter your email';
    render(<Input label="Email" placeholder={placeholder} value="" onChange={() => {}} />);
    
    expect(screen.getByPlaceholderText(placeholder)).toBeInTheDocument();
  });

  it('can be disabled', () => {
    render(<Input label="Email" disabled value="" onChange={() => {}} />);
    
    const input = screen.getByLabelText(/email/i);
    expect(input).toBeDisabled();
    expect(input).toHaveClass('bg-neutral-100', 'cursor-not-allowed');
  });

  it('renders with different types', () => {
    const { rerender } = render(<Input label="Email" type="email" value="" onChange={() => {}} />);
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email');

    rerender(<Input label="Password" type="password" value="" onChange={() => {}} />);
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('type', 'password');
  });

  it('renders with custom className', () => {
    render(<Input label="Email" className="custom-class" value="" onChange={() => {}} />);
    
    const input = screen.getByLabelText(/email/i);
    expect(input).toHaveClass('custom-class');
  });

  it('applies error styles when error is present', () => {
    render(<Input label="Email" error="Error message" value="" onChange={() => {}} />);
    
    const input = screen.getByLabelText(/email/i);
    expect(input).toHaveClass('border-error-500', 'focus:ring-error-500');
  });
});

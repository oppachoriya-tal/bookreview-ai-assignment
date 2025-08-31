import React, { forwardRef } from 'react';
import { InputProps } from '@/types';

const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  required = false,
  disabled = false,
  placeholder,
  value,
  onChange,
  type = 'text',
  className = '',
  ...props
}, ref) => {
  const inputId = `input-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className="w-full">
      {label && (
        <label 
          htmlFor={inputId}
          className="block text-sm font-medium text-neutral-700 mb-2"
        >
          {label}
          {required && <span className="text-error-600 ml-1">*</span>}
        </label>
      )}
      
      <input
        id={inputId}
        ref={ref}
        type={type}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className={`
          w-full px-3 py-2 border border-neutral-300 rounded-md shadow-sm
          placeholder-neutral-400
          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
          disabled:bg-neutral-100 disabled:cursor-not-allowed
          ${error ? 'border-error-500 focus:ring-error-500 focus:border-error-500' : ''}
          ${className}
        `}
        {...props}
      />
      
      {error && (
        <p className="mt-1 text-sm text-error-600">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;

import React from 'react';

const Input = ({
  label,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  error = '',
  disabled = false,
  required = false,
  className = '',
  icon: Icon,
  ...props
}) => {
  const baseStyles = 'w-full px-4 py-2.5 border rounded-xl text-text placeholder-gray-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed';
  
  const errorStyles = error ? 'border-danger focus:ring-danger' : 'border-border focus:ring-primary';
  
  const classes = `${baseStyles} ${errorStyles} ${Icon ? 'pl-11' : ''} ${className}`;
  
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-text mb-1.5">
          {label}
          {required && <span className="text-danger ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            <Icon size={18} />
          </div>
        )}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={classes}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1 text-sm text-danger animate-fade-in">{error}</p>
      )}
    </div>
  );
};

export default Input;

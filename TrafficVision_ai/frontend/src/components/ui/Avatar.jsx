import React from 'react';

const Avatar = ({
  src,
  alt = 'Avatar',
  size = 'md',
  className = '',
  fallback,
  onClick,
}) => {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };
  
  const classes = `${sizes[size]} rounded-full overflow-hidden bg-primary-100 text-primary-600 font-semibold flex items-center justify-center ${onClick ? 'cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2' : ''} ${className}`;
  
  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };
  
  return (
    <div className={classes} onClick={onClick}>
      {src ? (
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.style.display = 'none';
          }}
        />
      ) : (
        <span>{fallback || getInitials(alt)}</span>
      )}
    </div>
  );
};

export default Avatar;

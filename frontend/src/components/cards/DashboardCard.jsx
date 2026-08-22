import React from 'react';

const DashboardCard = ({
  title,
  value,
  icon: Icon,
  trend = null,
  trendValue = '',
  variant = 'default',
  className = '',
}) => {
  const variants = {
    default: 'bg-card',
    primary: 'bg-primary text-white',
    success: 'bg-success text-white',
    warning: 'bg-warning text-white',
    danger: 'bg-danger text-white',
  };

  const trendColors = {
    up: 'text-success',
    down: 'text-danger',
    neutral: 'text-gray-500',
  };

  return (
    <div className={`p-6 rounded-xl shadow-soft hover:shadow-medium transition-all duration-300 ${variants[variant]} ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className={`text-sm font-medium ${variant === 'default' ? 'text-gray-500' : 'text-white/80'}`}>
            {title}
          </p>
          <p className={`text-2xl font-bold mt-2 ${variant === 'default' ? 'text-text' : 'text-white'}`}>
            {value}
          </p>
          {trend && (
            <div className={`flex items-center mt-2 text-sm ${trendColors[trend]}`}>
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={`p-3 rounded-lg ${variant === 'default' ? 'bg-gray-100' : 'bg-white/20'}`}>
            <Icon size={24} className={variant === 'default' ? 'text-primary' : 'text-white'} />
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardCard;

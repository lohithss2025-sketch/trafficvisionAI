import React from 'react';

const StatusCard = ({
  title,
  status,
  description,
  icon: Icon,
  timestamp,
  className = '',
}) => {
  const statusColors = {
    active: 'bg-success-100 text-success-700 border-success-200',
    inactive: 'bg-gray-100 text-gray-700 border-gray-200',
    pending: 'bg-warning-100 text-warning-700 border-warning-200',
    error: 'bg-danger-100 text-danger-700 border-danger-200',
    success: 'bg-success-100 text-success-700 border-success-200',
  };

  const iconColors = {
    active: 'text-success',
    inactive: 'text-gray-500',
    pending: 'text-warning',
    error: 'text-danger',
    success: 'text-success',
  };

  return (
    <div className={`p-5 rounded-xl bg-card border border-border shadow-soft hover:shadow-medium transition-all duration-300 ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-4 flex-1">
          {Icon && (
            <div className={`p-2.5 rounded-lg bg-gray-100 ${iconColors[status.toLowerCase()]}`}>
              <Icon size={20} />
            </div>
          )}
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-text">{title}</h3>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${statusColors[status.toLowerCase()]}`}>
                {status}
              </span>
            </div>
            {description && (
              <p className="text-sm text-gray-500 mt-1">{description}</p>
            )}
            {timestamp && (
              <p className="text-xs text-gray-400 mt-2">{timestamp}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatusCard;

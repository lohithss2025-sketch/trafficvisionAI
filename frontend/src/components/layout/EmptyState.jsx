import React from 'react';

const EmptyState = ({
  icon: Icon,
  title = 'No data found',
  description = 'There is no data to display at the moment.',
  action = null,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      {Icon && (
        <div className="w-16 h-16 mb-4 text-gray-300">
          <Icon size={64} />
        </div>
      )}
      <h3 className="text-lg font-semibold text-text mb-2">{title}</h3>
      <p className="text-sm text-gray-500 mb-6 max-w-md">{description}</p>
      {action && <div>{action}</div>}
    </div>
  );
};

export default EmptyState;

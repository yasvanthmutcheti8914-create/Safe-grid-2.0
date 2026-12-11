import React from 'react';

interface ConnectionIndicatorProps {
  status: 'connected' | 'not_configured' | 'degraded' | 'error' | 'active';
  label?: string;
}

export const ConnectionIndicator: React.FC<ConnectionIndicatorProps> = ({ status, label }) => {
  const isHealthy = status === 'connected' || status === 'active';
  const isWarning = status === 'not_configured' || status === 'degraded';

  const dotColor = isHealthy ? 'bg-[#237A57]' : isWarning ? 'bg-[#B7791F]' : 'bg-[#B42318]';
  const pingColor = isHealthy ? 'bg-[#237A57]' : isWarning ? 'bg-[#B7791F]' : 'bg-[#B42318]';

  return (
    <div className="inline-flex items-center space-x-1.5 text-xs text-slateText-muted">
      <span className="relative flex h-2 w-2">
        {isHealthy && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${pingColor} opacity-75`} />
        )}
        <span className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`} />
      </span>
      {label && <span className="font-medium text-slateText-muted">{label}</span>}
    </div>
  );
};

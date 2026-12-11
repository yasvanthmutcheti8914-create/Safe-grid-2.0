import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading operational telemetry...' }) => {
  return (
    <div className="bg-white border border-borderSubtle rounded-card p-12 text-center shadow-subtle flex flex-col items-center justify-center">
      <Loader2 className="w-8 h-8 text-brand-primary animate-spin mb-3" />
      <p className="text-xs font-medium text-slateText-muted">{message}</p>
    </div>
  );
};

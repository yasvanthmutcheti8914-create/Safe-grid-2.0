import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { SecondaryButton } from './Buttons';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Service Error',
  message,
  onRetry,
}) => {
  return (
    <div className="bg-white border border-[#FECACA] rounded-card p-8 text-center shadow-subtle flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-full bg-[#FEE2E2] flex items-center justify-center text-[#B42318] mb-3">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-slateText-main">{title}</h3>
      <p className="text-xs text-slateText-muted mt-1 max-w-md">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <SecondaryButton icon={RotateCcw} onClick={onRetry}>
            Retry Operation
          </SecondaryButton>
        </div>
      )}
    </div>
  );
};

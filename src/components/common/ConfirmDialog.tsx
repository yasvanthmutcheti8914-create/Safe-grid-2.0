import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { PrimaryButton, SecondaryButton, DangerButton } from './Buttons';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  requireReason?: boolean;
  reasonPlaceholder?: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm Action',
  cancelLabel = 'Cancel',
  isDestructive = false,
  requireReason = false,
  reasonPlaceholder = 'Provide operational rationale for audit logs...',
  onConfirm,
  onCancel,
  isLoading = false,
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (requireReason && !reason.trim()) {
      setError('A rationale is required for consequential operator actions.');
      return;
    }
    setError('');
    onConfirm(reason);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-none flex items-center justify-center p-4">
      <div className="bg-white rounded-modal border border-borderSubtle max-w-md w-full shadow-dropdown overflow-hidden transform transition-all">
        {/* Header */}
        <div className="p-4 border-b border-borderSubtle flex items-start justify-between">
          <div className="flex items-center space-x-2.5">
            <div className={`p-1.5 rounded-control ${isDestructive ? 'bg-[#FEE2E2] text-[#B42318]' : 'bg-[#FEF3C7] text-[#B7791F]'}`}>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-slateText-main">{title}</h3>
          </div>
          <button
            onClick={onCancel}
            className="text-slateText-muted hover:text-slateText-main p-1 rounded-control transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <p className="text-xs text-slateText-muted leading-relaxed">{description}</p>

          {requireReason && (
            <div className="space-y-1 pt-1">
              <label className="block text-[11px] font-medium text-slateText-muted uppercase tracking-wider">
                Operator Rationale (Required)
              </label>
              <textarea
                value={reason}
                onChange={e => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                placeholder={reasonPlaceholder}
                rows={3}
                className="w-full text-xs p-2.5 border border-borderSubtle rounded-control bg-white text-slateText-main focus:outline-none focus:ring-1 focus:ring-brand-primary"
              />
              {error && <p className="text-[11px] text-[#B42318]">{error}</p>}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#F8FAFC] border-t border-borderSubtle flex items-center justify-end space-x-2">
          <SecondaryButton onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </SecondaryButton>
          {isDestructive ? (
            <DangerButton onClick={handleConfirm} isLoading={isLoading}>
              {confirmLabel}
            </DangerButton>
          ) : (
            <PrimaryButton onClick={handleConfirm} isLoading={isLoading}>
              {confirmLabel}
            </PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
};

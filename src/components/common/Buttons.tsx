import React from 'react';
import { Loader2, LucideIcon } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const PrimaryButton: React.FC<ButtonProps> = ({
  children,
  isLoading,
  icon: Icon,
  size = 'md',
  className = '',
  disabled,
  ...props
}) => {
  const sizeClasses =
    size === 'sm' ? 'px-2.5 py-1.5 text-xs' :
    size === 'lg' ? 'px-4 py-2.5 text-sm' :
    'px-3.5 py-2 text-xs font-medium';

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-medium rounded-control transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-brand-primary bg-brand-primary hover:bg-brand-primary-hover text-white shadow-subtle disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5 mr-1.5" />
      ) : null}
      {children}
    </button>
  );
};

export const SecondaryButton: React.FC<ButtonProps> = ({
  children,
  isLoading,
  icon: Icon,
  size = 'md',
  className = '',
  disabled,
  ...props
}) => {
  const sizeClasses =
    size === 'sm' ? 'px-2.5 py-1.5 text-xs' :
    size === 'lg' ? 'px-4 py-2.5 text-sm' :
    'px-3.5 py-2 text-xs font-medium';

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-medium rounded-control transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-slate-400 bg-white hover:bg-slate-50 text-slateText-main border border-borderSubtle shadow-subtle disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5 mr-1.5 text-slateText-muted" />
      ) : null}
      {children}
    </button>
  );
};

export const DangerButton: React.FC<ButtonProps> = ({
  children,
  isLoading,
  icon: Icon,
  size = 'md',
  className = '',
  disabled,
  ...props
}) => {
  const sizeClasses =
    size === 'sm' ? 'px-2.5 py-1.5 text-xs' :
    size === 'lg' ? 'px-4 py-2.5 text-sm' :
    'px-3.5 py-2 text-xs font-medium';

  return (
    <button
      disabled={disabled || isLoading}
      className={`inline-flex items-center justify-center font-medium rounded-control transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-red-600 bg-[#B42318] hover:bg-[#991B1B] text-white shadow-subtle disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5 mr-1.5" />
      ) : null}
      {children}
    </button>
  );
};

export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label?: string }> = ({
  icon: Icon,
  label,
  className = '',
  ...props
}) => {
  return (
    <button
      title={label}
      aria-label={label}
      className={`p-1.5 rounded-control text-slateText-muted hover:text-slateText-main hover:bg-slate-100 transition-colors focus:outline-none focus:ring-1 focus:ring-brand-primary ${className}`}
      {...props}
    >
      <Icon className="w-4 h-4" />
    </button>
  );
};

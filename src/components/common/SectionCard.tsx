import React from 'react';

interface SectionCardProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  action,
  children,
  className = '',
}) => {
  return (
    <div className={`bg-white border border-borderSubtle rounded-card shadow-subtle overflow-hidden ${className}`}>
      <div className="px-4 py-3 border-b border-borderSubtle flex items-center justify-between bg-white">
        <div>
          <h3 className="text-sm font-semibold text-slateText-main">{title}</h3>
          {subtitle && <p className="text-xs text-slateText-muted mt-0.5">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
};

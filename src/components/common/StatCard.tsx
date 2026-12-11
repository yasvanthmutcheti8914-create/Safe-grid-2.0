import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  subtext?: string;
  statusColor?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon: Icon,
  subtext,
  statusColor = '#2563A6',
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-white border border-borderSubtle rounded-card p-4 transition-all duration-150 shadow-subtle ${
        onClick ? 'cursor-pointer hover:border-brand-primary hover:shadow-card' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slateText-muted uppercase tracking-wider">{label}</span>
        <div
          className="w-8 h-8 rounded-control flex items-center justify-center"
          style={{ backgroundColor: `${statusColor}15`, color: statusColor }}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <span className="text-2xl font-bold text-slateText-main">{value}</span>
        {subtext && <span className="text-xs text-slateText-muted">{subtext}</span>}
      </div>
    </div>
  );
};

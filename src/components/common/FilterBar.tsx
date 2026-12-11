import React from 'react';
import { RotateCcw } from 'lucide-react';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (val: string) => void;
}

export const FilterSelect: React.FC<FilterSelectProps> = ({ label, value, options, onChange }) => {
  return (
    <div className="flex items-center space-x-1.5 text-xs">
      <span className="text-slateText-muted whitespace-nowrap">{label}:</span>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-white border border-borderSubtle text-slateText-main rounded-control px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-brand-primary cursor-pointer hover:border-slate-400 transition-colors"
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
};

interface FilterBarProps {
  children: React.ReactNode;
  onReset?: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({ children, onReset }) => {
  return (
    <div className="bg-white border border-borderSubtle rounded-card p-3 mb-4 shadow-subtle flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 flex-1">{children}</div>
      {onReset && (
        <button
          onClick={onReset}
          className="inline-flex items-center text-xs text-slateText-muted hover:text-slateText-main font-medium py-1 px-2 rounded-control hover:bg-slate-50 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 mr-1 text-slateText-muted" />
          Reset Filters
        </button>
      )}
    </div>
  );
};

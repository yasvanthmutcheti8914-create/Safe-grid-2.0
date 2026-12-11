import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface PageHeaderProps {
  breadcrumbs?: BreadcrumbItem[];
  title: string;
  description: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  breadcrumbs,
  title,
  description,
  action,
  children,
}) => {
  return (
    <div className="mb-6 space-y-3">
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex items-center space-x-1.5 text-xs text-slateText-muted">
          {breadcrumbs.map((item, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
              {item.path ? (
                <Link to={item.path} className="hover:text-brand-primary transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span className="font-medium text-slateText-main">{item.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      {/* Main Header Title & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slateText-main">{title}</h1>
          <p className="text-xs text-slateText-muted mt-1 leading-normal">{description}</p>
        </div>
        {action && <div className="flex items-center space-x-2 flex-shrink-0">{action}</div>}
      </div>

      {/* Optional Secondary / Filter Area */}
      {children && <div className="pt-1">{children}</div>}
    </div>
  );
};

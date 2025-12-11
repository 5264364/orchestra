import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, children }) => {
  return (
    <div className="p-4 border-b border-gray-800 flex-shrink-0 flex justify-between items-center bg-[#0D1117]">
      <div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        <p className="text-sm text-gray-400 mt-1">{subtitle}</p>
      </div>
      <div className="flex items-center gap-4">
        {children}
      </div>
    </div>
  );
};

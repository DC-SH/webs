import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'blue' | 'teal' | 'amber' | 'green' | 'red' | 'gray' | 'slate';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export function Badge({ children, variant = 'blue', size = 'sm', dot = false }: BadgeProps) {
  const variants = {
    blue: 'bg-blue-100 text-blue-700 ring-blue-200',
    teal: 'bg-teal-100 text-teal-700 ring-teal-200',
    amber: 'bg-amber-100 text-amber-700 ring-amber-200',
    green: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
    red: 'bg-red-100 text-red-700 ring-red-200',
    gray: 'bg-gray-100 text-gray-600 ring-gray-200',
    slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  };

  const dotColors = {
    blue: 'bg-blue-500', teal: 'bg-teal-500', amber: 'bg-amber-500',
    green: 'bg-emerald-500', red: 'bg-red-500', gray: 'bg-gray-400', slate: 'bg-slate-400',
  };

  const sizes = { sm: 'px-2 py-0.5 text-xs', md: 'px-2.5 py-1 text-sm' };

  return (
    <span className={`inline-flex items-center gap-1.5 font-medium rounded-full ring-1 ${variants[variant]} ${sizes[size]}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`} />}
      {children}
    </span>
  );
}

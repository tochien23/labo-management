import React from 'react';
import { Loader2 } from 'lucide-react';

export interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  color?: string;
}

const sizeMap = {
  xs: 'w-3 h-3',
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
  xl: 'w-10 h-10',
};

export function Spinner({ size = 'md', className = '', color = 'text-sky-600' }: SpinnerProps) {
  return (
    <Loader2
      className={`animate-spin ${sizeMap[size]} ${color} ${className}`}
      aria-label="Đang tải..."
    />
  );
}

export function LoadingOverlay({ text = 'Đang tải dữ liệu...' }: { text?: string }) {
  return (
    <div className="absolute inset-0 bg-white/70 dark:bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center z-20 rounded-xl transition-all">
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-3">
        <Spinner size="lg" color="text-sky-600 dark:text-sky-500" />
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 animate-pulse">{text}</p>
      </div>
    </div>
  );
}

export function PageLoading({ text = 'Đang tải...' }: { text?: string }) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <div className="relative flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-sky-100 dark:border-slate-800 border-t-sky-600 dark:border-t-sky-500 animate-spin" />
        <span className="absolute text-sm">🦷</span>
      </div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse">{text}</p>
    </div>
  );
}


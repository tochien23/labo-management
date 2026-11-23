'use client';

import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { useAuthStore } from '@/lib/store/auth-store';
import { ThemeToggle } from '@/components/theme/theme-toggle';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard Tổng quan',
  '/orders/kanban': 'Bảng Kanban Đơn hàng',
  '/orders': 'Quản lý Đơn hàng',
  '/production': 'Theo dõi Công việc KTV',
  '/stock': 'Kho Nguyên vật liệu',
  '/reports': 'Báo cáo & Thống kê',
  '/users': 'Quản lý Nhân sự',
};

interface HeaderProps {
  onOpenMenu?: () => void;
}

export function Header({ onOpenMenu }: HeaderProps) {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const title = Object.entries(pageTitles).find(([k]) => pathname === k || (k !== '/orders' && pathname.startsWith(k)))?.[1]
    || (pathname.startsWith('/orders/') ? 'Chi tiết đơn hàng' : 'Labo Nha Khoa');

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 px-3.5 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between transition-colors shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onOpenMenu}
          className="md:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h2 className="font-semibold text-gray-800 dark:text-slate-100 text-sm sm:text-base truncate">{title}</h2>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 px-2 sm:px-2.5 py-1 rounded-full">
          <span className="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] sm:text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">Realtime</span>
        </div>
        <ThemeToggle />
      </div>
    </header>
  );
}

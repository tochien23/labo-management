'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { UserRole } from '@labo/shared';
import { LayoutDashboard, Package, LayoutGrid, Building2, FlaskConical, Warehouse, BarChart3, Users, LogOut, X } from 'lucide-react';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [UserRole.MANAGER, UserRole.TECHNICIAN, UserRole.RECEPTIONIST] },
  { href: '/orders', label: 'Đơn hàng', icon: Package, roles: [UserRole.MANAGER, UserRole.RECEPTIONIST] },
  { href: '/orders/kanban', label: 'Bảng Kanban', icon: LayoutGrid, roles: [UserRole.MANAGER, UserRole.TECHNICIAN, UserRole.RECEPTIONIST] },
  { href: '/customers', label: 'Nha khoa đối tác', icon: Building2, roles: [UserRole.MANAGER, UserRole.RECEPTIONIST] },
  { href: '/production', label: 'Công việc KTV', icon: FlaskConical, roles: [UserRole.MANAGER, UserRole.TECHNICIAN] },
  { href: '/stock', label: 'Kho vật liệu', icon: Warehouse, roles: [UserRole.MANAGER, UserRole.TECHNICIAN] },
  { href: '/reports', label: 'Báo cáo', icon: BarChart3, roles: [UserRole.MANAGER] },
  { href: '/users', label: 'Nhân sự', icon: Users, roles: [UserRole.MANAGER] },
];

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();

  const allowed = navItems.filter((item) => user?.role && item.roles.includes(user.role));

  const renderNavContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl sm:text-3xl">🦷</span>
            <div>
              <p className="font-bold text-gray-800 dark:text-slate-100 text-sm leading-tight">Labo Nha Khoa</p>
              <p className="text-[11px] sm:text-xs text-sky-600 dark:text-sky-400 font-medium">Hệ thống Quản lý Kỹ thuật số</p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Đóng menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="py-3 sm:py-4 px-3 space-y-1">
          {allowed.map(({ href, label, icon: Icon }) => {
            const active = href === '/orders' ? pathname === '/orders' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold shadow-xs'
                    : 'text-gray-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-gray-100 dark:border-slate-800 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-900/60 flex items-center justify-center text-sky-700 dark:text-sky-300 text-sm font-bold shrink-0">
            {user?.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-800 dark:text-slate-200 truncate">{user?.full_name}</p>
            <p className="text-xs text-gray-400 dark:text-slate-500">
              {user?.role === UserRole.MANAGER ? 'Quản lý' : user?.role === UserRole.TECHNICIAN ? 'Kỹ thuật viên' : 'Lễ tân'}
            </p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition w-full py-1.5 font-medium"
        >
          <LogOut className="w-4 h-4 shrink-0" /> Đăng xuất khỏi hệ thống
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="w-64 bg-white dark:bg-slate-900 border-r border-gray-100 dark:border-slate-800 hidden md:flex flex-col justify-between transition-colors shrink-0">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-all duration-300 ${
          isOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Drawer content */}
        <aside
          className={`fixed top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-slate-900 shadow-2xl transition-transform duration-300 ease-in-out ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderNavContent()}
        </aside>
      </div>
    </>
  );
}

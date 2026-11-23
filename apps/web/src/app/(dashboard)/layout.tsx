'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, token, _hasHydrated } = useAuthStore();
  const [ready, setReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    // Kiểm tra xem đã hydrate từ localStorage chưa
    if (!_hasHydrated) return;

    // Nếu đã hydrate xong mà thực sự không có token
    if (!token) {
      router.push('/login');
    } else {
      setReady(true);
    }
  }, [_hasHydrated, token, router]);

  // Trong lúc chờ Zustand đọc localStorage hoặc chưa có token, hiện loading mượt mà
  if (!_hasHydrated || !token || !ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 gap-3 transition-colors">
        <div className="relative flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-4 border-sky-100 dark:border-slate-800 border-t-sky-600 dark:border-t-sky-500 animate-spin" />
          <span className="absolute text-xs">🦷</span>
        </div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 animate-pulse">Đang khôi phục phiên làm việc...</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden transition-colors">
      <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header onOpenMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 bg-slate-50 dark:bg-slate-950 transition-colors">
          {children}
        </main>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '@/lib/api/auth';
import { useAuthStore } from '@/lib/store/auth-store';
import { Spinner } from '@/components/ui/spinner';

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { setAuth, token, _hasHydrated } = useAuthStore();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (_hasHydrated && token) {
      router.replace('/dashboard');
    }
  }, [_hasHydrated, token, router]);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    setError('');
    try {
      const res = await authApi.login(data.email, data.password);
      setAuth(res.user, res.access_token, res.refresh_token);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 to-blue-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 transition-colors">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 w-full max-w-md border border-gray-100 dark:border-slate-800">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🦷</div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Labo Nha Khoa</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">Hệ thống quản lý sản xuất</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Email</label>
            <input
              {...register('email')}
              type="email"
              placeholder="manager@labo.vn"
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm transition"
            />
            {errors.email && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1">Mật khẩu</label>
            <input
              {...register('password')}
              type="password"
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm transition"
            />
            {errors.password && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{errors.password.message}</p>}
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-300 rounded-lg px-4 py-2.5 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-600 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-60 text-sm inline-flex items-center justify-center gap-2 shadow-sm"
          >
            {loading ? (
              <>
                <Spinner size="sm" color="text-white" />
                <span>Đang xác thực đăng nhập...</span>
              </>
            ) : (
              'Đăng nhập'
            )}
          </button>
        </form>

        <div className="mt-6 p-4 bg-gray-50 dark:bg-slate-800/60 rounded-lg text-xs text-gray-500 dark:text-slate-400 space-y-1 border border-transparent dark:border-slate-800">
          <p className="font-semibold text-gray-700 dark:text-slate-300">Tài khoản demo:</p>
          <p>👑 Quản lý: <span className="font-mono text-gray-800 dark:text-slate-200">manager@labo.vn</span> / <span className="font-mono text-gray-800 dark:text-slate-200">Manager@123</span></p>
          <p>⚙️ Kỹ thuật viên: <span className="font-mono text-gray-800 dark:text-slate-200">tech1@labo.vn</span> / <span className="font-mono text-gray-800 dark:text-slate-200">Tech@123</span></p>
          <p>📋 Lễ tân: <span className="font-mono text-gray-800 dark:text-slate-200">receptionist@labo.vn</span> / <span className="font-mono text-gray-800 dark:text-slate-200">Recept@123</span></p>
        </div>
      </div>
    </div>
  );
}

export default function RootLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="relative flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-sky-100 dark:border-slate-800 border-t-sky-600 dark:border-t-sky-500 animate-spin" />
        <span className="absolute text-sm">🦷</span>
      </div>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse">Đang tải ứng dụng...</p>
    </div>
  );
}


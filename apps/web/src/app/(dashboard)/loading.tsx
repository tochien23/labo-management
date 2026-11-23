export default function DashboardLoading() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200/80 dark:bg-slate-700/50 rounded-lg animate-pulse" />
          <div className="h-4 w-72 bg-slate-100 dark:bg-slate-800/80 rounded-md animate-pulse" />
        </div>
        <div className="h-9 w-32 bg-slate-200/80 dark:bg-slate-700/50 rounded-lg animate-pulse" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-100 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800/80 animate-pulse" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-20 bg-slate-100 dark:bg-slate-800/80 rounded animate-pulse" />
                <div className="h-6 w-12 bg-slate-200/80 dark:bg-slate-700/50 rounded animate-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-100 dark:border-slate-800 p-8 flex flex-col items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-sky-100 dark:border-slate-800 border-t-sky-600 dark:border-t-sky-500 animate-spin" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 animate-pulse">Đang tải dữ liệu phân hệ...</p>
        </div>
      </div>
    </div>
  );
}


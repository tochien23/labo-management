'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/api/reports';
import { format, subDays, startOfMonth, startOfQuarter } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Download,
  TrendingUp,
  AlertOctagon,
  CheckCircle2,
  Package,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  Calendar,
  Layers,
  Coins,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

export default function ReportsPage() {
  const [from, setFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Quick preset helper
  const handlePreset = (type: '7d' | '30d' | 'this_month' | 'this_quarter') => {
    const today = new Date();
    const toStr = format(today, 'yyyy-MM-dd');
    setTo(toStr);

    if (type === '7d') {
      setFrom(format(subDays(today, 7), 'yyyy-MM-dd'));
    } else if (type === '30d') {
      setFrom(format(subDays(today, 30), 'yyyy-MM-dd'));
    } else if (type === 'this_month') {
      setFrom(format(startOfMonth(today), 'yyyy-MM-dd'));
    } else if (type === 'this_quarter') {
      setFrom(format(startOfQuarter(today), 'yyyy-MM-dd'));
    }
  };

  const handleDateChange = (field: 'from' | 'to', value: string) => {
    if (field === 'from') {
      setFrom(value);
      if (value > to) setTo(value);
    } else {
      setTo(value);
      if (value < from) setFrom(value);
    }
  };

  // 1. Order Production Report
  const {
    data: orderReport,
    isLoading: loadingOrders,
    isError: errorOrders,
    refetch: refetchOrders,
  } = useQuery({
    queryKey: ['report-orders', from, to],
    queryFn: () => reportsApi.getOrderReport(from, to),
  });

  // 2. Financial & BOM Report
  const {
    data: financialReport,
    isLoading: loadingFinancial,
    isError: errorFinancial,
    refetch: refetchFinancial,
  } = useQuery({
    queryKey: ['report-financial', from, to],
    queryFn: () => reportsApi.getFinancialReport(from, to),
  });

  // 3. Stock Summary (Real-time)
  const {
    data: stockReport,
    isLoading: loadingStock,
    isError: errorStock,
    refetch: refetchStock,
  } = useQuery({
    queryKey: ['report-stock'],
    queryFn: reportsApi.getStockReport,
  });

  // 4. Technician Performance
  const {
    data: techReport = [],
    isLoading: loadingTech,
    isError: errorTech,
    refetch: refetchTech,
  } = useQuery({
    queryKey: ['report-tech', from, to],
    queryFn: () => reportsApi.getTechnicianReport(from, to),
  });

  // Sort descending by task count and provide formatted technician names
  const chartData = useMemo(() => {
    return [...techReport]
      .sort((a: any, b: any) => (b.task_count || 0) - (a.task_count || 0))
      .map((t: any) => {
        const fullName = t.user?.full_name || 'KTV Chưa rõ';
        const parts = fullName.trim().split(/\s+/);
        // Take last 2 words (e.g., "Văn Nam") for unambiguous short label on X axis
        const shortName = parts.length > 1 ? parts.slice(-2).join(' ') : fullName;
        return {
          name: shortName,
          fullName,
          tasks: t.task_count || 0,
          avg: Math.round(t.avg_duration_min || 0),
        };
      });
  }, [techReport]);

  const handleExportCsv = () => {
    const url = reportsApi.getExportOrdersCsvUrl(from, to);
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      {/* ─── Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-slate-100">
            Báo cáo & Phân tích Dữ liệu Xưởng
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
            Theo dõi tiến độ, tỷ lệ đúng hạn, định mức vật tư BOM và năng suất KTV
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          aria-label="Xuất dữ liệu đơn hàng ra file CSV"
          className="flex items-center gap-2 bg-slate-900 dark:bg-slate-800 text-white px-3.5 sm:px-4 py-2 rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold shadow-xs transition self-start sm:self-auto shrink-0"
        >
          <Download className="w-4 h-4" /> Xuất dữ liệu đơn hàng (CSV)
        </button>
      </div>

      {/* ─── Filter & Date Range Bar with Presets ─────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 shrink-0">
            <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Khoảng thời gian:</span>
          </span>

          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
            <input
              type="date"
              id="date-from"
              aria-label="Từ ngày"
              value={from}
              onChange={(e) => handleDateChange('from', e.target.value)}
              className="border border-gray-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <span className="text-slate-400 dark:text-slate-500 font-bold" aria-hidden="true">→</span>
            <input
              type="date"
              id="date-to"
              aria-label="Đến ngày"
              value={to}
              onChange={(e) => handleDateChange('to', e.target.value)}
              className="border border-gray-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden lg:inline mr-1">
            Chọn nhanh:
          </span>
          <button
            type="button"
            onClick={() => handlePreset('7d')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
          >
            7 ngày
          </button>
          <button
            type="button"
            onClick={() => handlePreset('30d')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
          >
            30 ngày
          </button>
          <button
            type="button"
            onClick={() => handlePreset('this_month')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
          >
            Tháng này
          </button>
          <button
            type="button"
            onClick={() => handlePreset('this_quarter')}
            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition"
          >
            Quý này
          </button>
        </div>
      </div>

      {/* ─── Section 1: Production KPIs ─────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span>Tiến độ & Chất lượng Sản xuất</span>
          </h2>
          {errorOrders && (
            <button
              onClick={() => refetchOrders()}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Thử lại
            </button>
          )}
        </div>

        {errorOrders ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-4 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Không thể tải dữ liệu tiến độ đơn hàng. Vui lòng bấm thử lại.</span>
          </div>
        ) : loadingOrders ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-7 w-24" />
                <Skeleton className="h-3 w-28" />
              </div>
            ))}
          </div>
        ) : orderReport ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {/* Card 1: Total Received */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs transition hover:border-slate-300 dark:hover:border-slate-700">
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">
                Tổng ca tiếp nhận
              </p>
              <p className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900 dark:text-slate-100">
                {orderReport.total} <span className="text-xs font-normal text-slate-400">ca</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Đang chế tác: <strong>{orderReport.inProgress}</strong></span>
              </p>
            </div>

            {/* Card 2: On-Time Delivery Rate */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs transition hover:border-emerald-200 dark:hover:border-emerald-900/60">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 uppercase font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Đúng hạn (On-Time)
              </p>
              <p className="text-2xl sm:text-3xl font-bold mt-1 text-emerald-700 dark:text-emerald-400">
                {orderReport.onTimeRate}%
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Đã giao khách: <strong>{orderReport.done}</strong> ca
              </p>
            </div>

            {/* Card 3: QC Rejection Rate */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs transition hover:border-rose-200 dark:hover:border-rose-900/60">
              <p className="text-xs text-rose-700 dark:text-rose-400 uppercase font-semibold flex items-center gap-1">
                <AlertOctagon className="w-3.5 h-3.5" /> Tỷ lệ lỗi kiểm thử QC
              </p>
              <p className="text-2xl sm:text-3xl font-bold mt-1 text-rose-700 dark:text-rose-400">
                {orderReport.qcRejectionRate}%
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Đã duyệt: <strong>{orderReport.qcCheckedCount}</strong> lượt KCS
              </p>
            </div>

            {/* Card 4: Production Revenue */}
            <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs transition hover:border-sky-200 dark:hover:border-sky-900/60">
              <p className="text-xs text-sky-700 dark:text-sky-400 uppercase font-semibold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Doanh thu xuất xưởng
              </p>
              <p className="text-xl sm:text-2xl font-bold mt-1 text-sky-700 dark:text-sky-400 truncate">
                {Number(orderReport.revenue).toLocaleString('vi-VN')} ₫
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Tính theo các ca đã hoàn tất
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* ─── Section 2: Financial & BOM Breakdown ───────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
              <Coins className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Hiệu quả Tài chính & Chi phí Tiêu hao Vật liệu (BOM)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tính toán tự động theo định mức kỹ thuật số: phôi sứ Zirconia, kim loại Co-Cr, bột sứ đắp
            </p>
          </div>
          {errorFinancial && (
            <button
              onClick={() => refetchFinancial()}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Thử lại
            </button>
          )}
        </div>

        {errorFinancial ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Không thể tính toán chi phí tài chính. Vui lòng tải lại trang.</span>
          </div>
        ) : loadingFinancial ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-6 w-32" />
              </div>
            ))}
          </div>
        ) : financialReport ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 uppercase font-semibold">
                Doanh thu ca hoàn thành
              </p>
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 mt-1 truncate">
                {Number(financialReport.revenue).toLocaleString('vi-VN')} ₫
              </p>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-100 dark:border-amber-900/50">
              <p className="text-xs text-amber-800 dark:text-amber-300 uppercase font-semibold">
                Chi phí vật liệu tiêu hao (BOM)
              </p>
              <p className="text-lg sm:text-xl font-bold text-amber-800 dark:text-amber-300 mt-1 truncate">
                {Number(financialReport.material_cost).toLocaleString('vi-VN')} ₫
              </p>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/50">
              <p className="text-xs text-emerald-800 dark:text-emerald-300 uppercase font-semibold">
                Lợi nhuận gộp ước tính
              </p>
              <p className="text-lg sm:text-xl font-bold text-emerald-800 dark:text-emerald-300 mt-1 truncate">
                {Number(financialReport.gross_profit).toLocaleString('vi-VN')} ₫
              </p>
            </div>
            <div className="bg-sky-50 dark:bg-sky-950/40 p-4 rounded-xl border border-sky-100 dark:border-sky-900/50">
              <p className="text-xs text-sky-800 dark:text-sky-300 uppercase font-semibold">
                Tỷ suất lợi nhuận gộp
              </p>
              <p className="text-lg sm:text-xl font-bold text-sky-800 dark:text-sky-300 mt-1">
                {financialReport.profit_margin_percent}%
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* ─── Section 3: Technician Performance Chart ────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Năng suất Kỹ thuật viên (Số công đoạn chế tác hoàn tất)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Xếp hạng theo khối lượng công việc hoàn thành của từng nhân sự xưởng
            </p>
          </div>
          {errorTech && (
            <button
              onClick={() => refetchTech()}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Thử lại
            </button>
          )}
        </div>

        {errorTech ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Không thể tải dữ liệu năng suất nhân sự.</span>
          </div>
        ) : loadingTech ? (
          <div className="h-64 flex flex-col justify-end gap-2 p-4">
            <div className="flex items-end gap-4 h-48">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex-1" style={{ height: `${35 + (i % 4) * 15}%` }}>
                  <Skeleton className="w-full h-full" />
                </div>
              ))}
            </div>
            <Skeleton className="h-4 w-full" />
          </div>
        ) : chartData.length > 0 ? (
          <div className="h-64 sm:h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#64748b" opacity={0.2} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 shadow-lg text-xs space-y-1">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{item.fullName}</p>
                        <p className="text-sky-600 dark:text-sky-400 font-semibold">
                          Số công đoạn hoàn thành: <span className="font-bold">{item.tasks}</span>
                        </p>
                        {item.avg > 0 && (
                          <p className="text-slate-500 dark:text-slate-400">
                            Thời gian trung bình: <strong>{item.avg} phút/bước</strong>
                          </p>
                        )}
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="tasks"
                  fill="#0284c7"
                  radius={[6, 6, 0, 0]}
                  name="Số công đoạn"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-48 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 dark:text-slate-400 gap-1.5">
            <p className="font-semibold text-slate-700 dark:text-slate-300">Chưa có công đoạn nào hoàn tất</p>
            <p>Không ghi nhận dữ liệu chế tác của Kỹ thuật viên trong khoảng thời gian đã chọn.</p>
          </div>
        )}
      </div>

      {/* ─── Section 4: Real-time Stock Summary ─────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-gray-900 dark:text-slate-100 text-sm sm:text-base flex items-center gap-2">
                <Package className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Tổng quan Tài sản Kho Vật liệu Xưởng</span>
              </h2>
              <span className="text-[10px] uppercase font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                Thời gian thực
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tồn kho hiện hữu tại xưởng (phản ánh thời điểm hiện tại, không phụ thuộc khoảng ngày lọc)
            </p>
          </div>
          {errorStock && (
            <button
              onClick={() => refetchStock()}
              className="text-xs text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 font-semibold self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Thử lại
            </button>
          )}
        </div>

        {errorStock ? (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Không thể tải dữ liệu tồn kho.</span>
          </div>
        ) : loadingStock ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl space-y-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-7 w-20" />
              </div>
            ))}
          </div>
        ) : stockReport ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {/* Stock 1: Total Materials */}
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-600 dark:text-slate-400 uppercase font-semibold">
                Danh mục vật liệu đang quản lý
              </p>
              <p className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-200 mt-1">
                {stockReport.total_materials} <span className="text-xs font-normal text-slate-400">loại</span>
              </p>
            </div>

            {/* Stock 2: Low Stock Warning (Clickable to /stock) */}
            <Link
              href="/stock"
              className="group bg-rose-50 dark:bg-rose-950/40 rounded-xl p-4 border border-rose-100 dark:border-rose-900/50 hover:border-rose-300 dark:hover:border-rose-800 transition flex items-center justify-between"
              title="Xem danh sách vật tư cần nhập thêm"
            >
              <div>
                <p className="text-xs text-rose-700 dark:text-rose-400 uppercase font-semibold flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> Mặt hàng cần nhập thêm
                </p>
                <p className="text-xl sm:text-2xl font-bold text-rose-700 dark:text-rose-400 mt-1">
                  {stockReport.low_stock_count} <span className="text-xs font-normal text-rose-400">loại thiếu</span>
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-rose-400 group-hover:text-rose-700 group-hover:translate-x-1 transition shrink-0" />
            </Link>

            {/* Stock 3: Total Asset Value */}
            <div className="bg-sky-50 dark:bg-sky-950/40 rounded-xl p-4 border border-sky-100 dark:border-sky-900/50">
              <p className="text-xs text-sky-800 dark:text-sky-300 uppercase font-semibold">
                Tổng giá trị tồn kho quy đổi
              </p>
              <p className="text-lg sm:text-xl font-bold text-sky-800 dark:text-sky-300 mt-1 truncate">
                {Number(stockReport.total_value).toLocaleString('vi-VN')} ₫
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

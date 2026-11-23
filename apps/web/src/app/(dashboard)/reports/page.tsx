'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '@/lib/api/reports';
import { format, subDays } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, TrendingUp, AlertOctagon, CheckCircle2, DollarSign } from 'lucide-react';

export default function ReportsPage() {
  const [from, setFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'));

  const { data: orderReport } = useQuery({
    queryKey: ['report-orders', from, to],
    queryFn: () => reportsApi.getOrderReport(from, to),
  });

  const { data: financialReport } = useQuery({
    queryKey: ['report-financial', from, to],
    queryFn: () => reportsApi.getFinancialReport(from, to),
  });

  const { data: stockReport } = useQuery({
    queryKey: ['report-stock'],
    queryFn: reportsApi.getStockReport,
  });

  const { data: techReport = [] } = useQuery({
    queryKey: ['report-tech', from, to],
    queryFn: () => reportsApi.getTechnicianReport(from, to),
  });

  const chartData = techReport.map((t: any) => ({
    name: t.user?.full_name?.split(' ').pop(),
    tasks: t.task_count,
    avg: t.avg_duration_min,
  }));

  const handleExportCsv = () => {
    const url = reportsApi.getExportOrdersCsvUrl(from, to);
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-slate-100">Báo cáo & Phân tích Dữ liệu Sản xuất</h1>
          <p className="text-gray-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">Sản lượng, tỷ lệ đúng hạn, năng suất KTV và hiệu quả tài chính</p>
        </div>
        <button
          onClick={handleExportCsv}
          className="flex items-center gap-2 bg-slate-900 dark:bg-slate-800 text-white px-3.5 sm:px-4 py-2 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold shadow-sm transition self-start sm:self-auto shrink-0"
        >
          <Download className="w-4 h-4" /> Xuất dữ liệu Excel / CSV
        </button>
      </div>

      {/* Date range picker */}
      <div className="flex flex-wrap sm:flex-nowrap gap-2 sm:gap-3 items-center bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-3 sm:px-4 sm:py-3 shadow-sm w-full sm:w-fit text-xs sm:text-sm">
        <label className="font-semibold text-gray-700 dark:text-slate-300 shrink-0">Khoảng thời gian:</label>
        <div className="flex items-center gap-2 flex-1 sm:flex-initial">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded px-2.5 py-1 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 flex-1 sm:flex-initial"
          />
          <span className="text-gray-400 dark:text-slate-500">→</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-200 rounded px-2.5 py-1 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 flex-1 sm:flex-initial"
          />
        </div>
      </div>

      {/* Production KPIs */}
      {orderReport && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <p className="text-xs text-gray-400 dark:text-slate-500 uppercase font-medium">Tổng đơn tiếp nhận</p>
            <p className="text-2xl font-bold mt-1 text-gray-900 dark:text-slate-100">{orderReport.total}</p>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Đang chạy: {orderReport.inProgress} đơn</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <p className="text-xs text-emerald-600 dark:text-emerald-400 uppercase font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Đúng hạn (On-Time)
            </p>
            <p className="text-2xl font-bold mt-1 text-emerald-700 dark:text-emerald-400">{orderReport.onTimeRate}%</p>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Hoàn thành: {orderReport.done} đơn</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <p className="text-xs text-rose-500 dark:text-rose-400 uppercase font-medium flex items-center gap-1">
              <AlertOctagon className="w-3.5 h-3.5" /> Tỷ lệ lỗi QC
            </p>
            <p className="text-2xl font-bold mt-1 text-rose-600 dark:text-rose-400">{orderReport.qcRejectionRate}%</p>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Số bước kiểm tra: {orderReport.qcCheckedCount}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-5 shadow-sm">
            <p className="text-xs text-sky-600 dark:text-sky-400 uppercase font-medium flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Doanh thu sản xuất
            </p>
            <p className="text-2xl font-bold mt-1 text-sky-700 dark:text-sky-400">
              {Number(orderReport.revenue).toLocaleString('vi-VN')} ₫
            </p>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">Đơn đã giao</p>
          </div>
        </div>
      )}

      {/* Financial & Material Cost Breakdown (BOM) */}
      {financialReport && (
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-gray-800 dark:text-slate-100 text-base mb-1">Hiệu quả Tài chính & Chi phí Nguyên vật liệu</h2>
          <p className="text-xs text-gray-400 dark:text-slate-500 mb-5">
            Tính toán chi phí tiêu hao nguyên vật liệu theo định mức kỹ thuật số (BOM)
          </p>

          <div className="grid grid-cols-4 gap-4 pt-2">
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Tổng doanh thu</p>
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                {Number(financialReport.revenue).toLocaleString('vi-VN')} ₫
              </p>
            </div>
            <div className="bg-amber-50 dark:bg-amber-950/40 p-4 rounded-xl border border-amber-100 dark:border-amber-900/50">
              <p className="text-xs text-amber-700 dark:text-amber-400 uppercase font-semibold">Chi phí vật liệu (BOM)</p>
              <p className="text-xl font-bold text-amber-800 dark:text-amber-300 mt-1">
                {Number(financialReport.material_cost).toLocaleString('vi-VN')} ₫
              </p>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/40 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/50">
              <p className="text-xs text-emerald-700 dark:text-emerald-400 uppercase font-semibold">Lợi nhuận gộp ước tính</p>
              <p className="text-xl font-bold text-emerald-800 dark:text-emerald-300 mt-1">
                {Number(financialReport.gross_profit).toLocaleString('vi-VN')} ₫
              </p>
            </div>
            <div className="bg-sky-50 dark:bg-sky-950/40 p-4 rounded-xl border border-sky-100 dark:border-sky-900/50">
              <p className="text-xs text-sky-700 dark:text-sky-400 uppercase font-semibold">Tỷ suất lợi nhuận</p>
              <p className="text-xl font-bold text-sky-800 dark:text-sky-300 mt-1">{financialReport.profit_margin_percent}%</p>
            </div>
          </div>
        </div>
      )}

      {/* Technician Performance Chart */}
      {chartData.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-gray-800 dark:text-slate-100 text-base mb-1">Năng suất Kỹ thuật viên (Số công đoạn hoàn thành)</h2>
          <p className="text-xs text-gray-400 dark:text-slate-500 mb-6">Đo lường năng lực và khối lượng hoàn thành của từng nhân sự</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="tasks" fill="#0284c7" radius={[6, 6, 0, 0]} name="Số công đoạn" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Stock Summary */}
      {stockReport && (
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-gray-800 dark:text-slate-100 text-base mb-4">Tổng quan tài sản kho nguyên vật liệu</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4">
              <p className="text-xs text-gray-500 dark:text-slate-400 uppercase font-medium">Danh mục vật liệu đang quản lý</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200 mt-1">{stockReport.total_materials} loại</p>
            </div>
            <div className="bg-rose-50 dark:bg-rose-950/40 rounded-xl p-4">
              <p className="text-xs text-rose-600 dark:text-rose-400 uppercase font-medium">Mặt hàng cần nhập thêm</p>
              <p className="text-2xl font-bold text-rose-700 dark:text-rose-400 mt-1">{stockReport.low_stock_count} loại</p>
            </div>
            <div className="bg-sky-50 dark:bg-sky-950/40 rounded-xl p-4">
              <p className="text-xs text-sky-600 dark:text-sky-400 uppercase font-medium">Tổng giá trị tồn kho quy đổi</p>
              <p className="text-xl font-bold text-sky-800 dark:text-sky-300 mt-1">
                {Number(stockReport.total_value).toLocaleString('vi-VN')} ₫
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

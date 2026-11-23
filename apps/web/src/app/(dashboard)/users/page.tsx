'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api/users';
import { UserRole } from '@labo/shared';
import { useAuthStore } from '@/lib/store/auth-store';
import { Plus, Pencil, Trash2, Shield, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { UserCardSkeleton } from '@/components/ui/skeleton';

const roleLabel: Record<UserRole, string> = {
  [UserRole.MANAGER]: 'Quản lý',
  [UserRole.TECHNICIAN]: 'Kỹ thuật viên',
  [UserRole.RECEPTIONIST]: 'Lễ tân',
};

const COMMON_SPECIALIZATIONS = [
  'Kim loại',
  'Đắp sứ',
  'CAD/CAM',
  'Không kim loại',
  'Đúc kim loại',
  'Hàm khung',
  'Chỉnh nha',
  'Tháo lắp',
];

export default function UsersPage() {
  const qc = useQueryClient();
  const { user: currentUser } = useAuthStore();
  const [showCreate, setShowCreate] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [deletingUser, setDeletingUser] = useState<any>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: usersApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => usersApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      setShowCreate(false);
      setFeedback({ type: 'success', message: 'Thêm nhân viên thành công!' });
      setTimeout(() => setFeedback(null), 4000);
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        message: err?.response?.data?.message || 'Không thể tạo nhân viên',
      });
      setTimeout(() => setFeedback(null), 4000);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => usersApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      setEditingUser(null);
      setFeedback({ type: 'success', message: 'Cập nhật quyền và thông tin thành công!' });
      setTimeout(() => setFeedback(null), 4000);
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        message: err?.response?.data?.message || 'Không thể cập nhật nhân viên',
      });
      setTimeout(() => setFeedback(null), 4000);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => usersApi.delete(id),
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ['users'] });
      setDeletingUser(null);
      setFeedback({ type: 'success', message: res?.message || 'Đã xử lý xóa/vô hiệu hóa nhân viên!' });
      setTimeout(() => setFeedback(null), 4000);
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        message: err?.response?.data?.message || 'Không thể xóa nhân viên',
      });
      setTimeout(() => setFeedback(null), 4000);
    },
  });

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100">Quản lý Nhân viên & Phân quyền</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm mt-0.5">
            Quản trị viên có toàn quyền thêm, cập nhật vai trò, chuyên môn sản xuất và xóa/khóa tài khoản
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 bg-sky-600 text-white px-4 py-2.5 rounded-lg hover:bg-sky-700 text-sm font-medium shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Thêm nhân viên
        </button>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`p-3.5 rounded-lg flex items-center justify-between text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 text-red-800 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* User Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <UserCardSkeleton key={i} />
          ))
        ) : users.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-400 dark:text-slate-500">Chưa có nhân viên nào</div>
        ) : (
          users.map((u: any) => {
            const isMe = currentUser?.id === u.id;
            return (
              <div
                key={u.id}
                className={`bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm flex flex-col justify-between transition hover:shadow-md ${
                  u.is_active
                    ? 'border-gray-100 dark:border-slate-800'
                    : 'border-gray-200 dark:border-slate-800/80 bg-gray-50/60 dark:bg-slate-900/50 opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-sky-100 dark:bg-sky-950/80 flex items-center justify-center text-sky-700 dark:text-sky-300 font-bold text-base flex-shrink-0">
                        {u.full_name?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-800 dark:text-slate-100 truncate">{u.full_name}</p>
                          {isMe && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold">
                              Bạn
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 dark:text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      title={u.is_active ? 'Đang hoạt động' : 'Tài khoản đã bị khóa'}
                      className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full font-medium ${
                        u.is_active
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60'
                          : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-slate-700'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                      {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </div>

                  {/* Role & Specializations */}
                  <div className="mt-4 pt-3 border-t border-gray-50 dark:border-slate-800 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">Vai trò:</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-medium inline-flex items-center gap-1 ${
                          u.role === UserRole.MANAGER
                            ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                            : u.role === UserRole.TECHNICIAN
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Shield className="w-3 h-3" />
                        {roleLabel[u.role as UserRole]}
                      </span>
                    </div>

                    {u.role === UserRole.TECHNICIAN && (
                      <div className="flex items-start gap-2">
                        <span className="text-xs text-gray-500 dark:text-slate-400 font-medium whitespace-nowrap mt-0.5">Chuyên môn:</span>
                        <div className="flex gap-1 flex-wrap">
                          {u.specializations && u.specializations.length > 0 ? (
                            u.specializations.map((s: string) => (
                              <span
                                key={s}
                                className="text-[11px] px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-purple-900/60 font-medium"
                              >
                                {s}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-gray-400 dark:text-slate-500 italic">Chưa phân công</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    onClick={() => setEditingUser(u)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 rounded-lg hover:bg-sky-100 dark:hover:bg-sky-900/50 transition"
                    title="Chỉnh sửa vai trò & thông tin"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Sửa vai trò / Thông tin
                  </button>

                  <button
                    onClick={() => setDeletingUser(u)}
                    disabled={isMe}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-300 bg-red-50 dark:bg-red-950/50 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 transition disabled:opacity-40 disabled:cursor-not-allowed"
                    title={isMe ? 'Không thể tự xóa tài khoản của chính mình' : 'Xóa hoặc vô hiệu hóa nhân viên'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreate={(data: any) => createMutation.mutate(data)}
          loading={createMutation.isPending}
        />
      )}

      {/* Edit Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          isSelf={currentUser?.id === editingUser.id}
          onClose={() => setEditingUser(null)}
          onUpdate={(data: any) => updateMutation.mutate({ id: editingUser.id, data })}
          loading={updateMutation.isPending}
        />
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {deletingUser && (
        <DeleteUserModal
          user={deletingUser}
          onClose={() => setDeletingUser(null)}
          onConfirm={() => deleteMutation.mutate(deletingUser.id)}
          loading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

// ─── Modal Thêm Nhân Viên ─────────────────────────────────────────────────────

function CreateUserModal({ onClose, onCreate, loading }: any) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: UserRole.TECHNICIAN,
    specializations: [] as string[],
  });

  const toggleSpec = (spec: string) => {
    setForm(prev => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter(s => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-800 dark:text-slate-100 text-lg">Thêm nhân viên mới</h2>
          <button onClick={onClose} className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Họ và tên *</label>
            <input
              type="text"
              placeholder="Nguyễn Văn A"
              value={form.full_name}
              onChange={e => setForm({ ...form, full_name: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Email đăng nhập *</label>
            <input
              type="email"
              placeholder="user@labo.vn"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Mật khẩu khởi tạo * (tối thiểu 6 ký tự)</label>
            <input
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Phân quyền Vai trò *</label>
            <select
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value as UserRole })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value={UserRole.TECHNICIAN}>Kỹ thuật viên (Sản xuất)</option>
              <option value={UserRole.RECEPTIONIST}>Lễ tân (Tiếp nhận & Giao nhận)</option>
              <option value={UserRole.MANAGER}>Quản lý Labo (Toàn quyền hệ thống)</option>
            </select>
          </div>

          {form.role === UserRole.TECHNICIAN && (
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase block mb-1">
                Chuyên môn sản xuất (Chọn các khâu phụ trách)
              </label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {COMMON_SPECIALIZATIONS.map(spec => {
                  const selected = form.specializations.includes(spec);
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => toggleSpec(spec)}
                      className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition ${
                        selected
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {selected ? `✓ ${spec}` : `+ ${spec}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ
          </button>
          <button
            onClick={() => onCreate(form)}
            disabled={!form.full_name || !form.email || form.password.length < 6 || loading}
            className="flex-1 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition"
          >
            {loading ? 'Đang tạo...' : 'Tạo nhân viên'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Modal Sửa Vai Trò & Thông Tin ───────────────────────────────────────────

function EditUserModal({ user, isSelf, onClose, onUpdate, loading }: any) {
  const [form, setForm] = useState({
    full_name: user.full_name || '',
    email: user.email || '',
    role: (user.role as UserRole) || UserRole.TECHNICIAN,
    specializations: (user.specializations as string[]) || [],
    is_active: user.is_active ?? true,
    password: '',
  });

  const toggleSpec = (spec: string) => {
    setForm(prev => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter(s => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  const handleSave = () => {
    const payload: any = {
      full_name: form.full_name,
      email: form.email,
      role: form.role,
      specializations: form.role === UserRole.TECHNICIAN ? form.specializations : [],
      is_active: form.is_active,
    };
    if (form.password && form.password.trim().length >= 6) {
      payload.password = form.password.trim();
    }
    onUpdate(payload);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-100 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-gray-800 dark:text-slate-100 text-lg">Chỉnh sửa Vai trò & Thông tin</h2>
            <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5">{user.email}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Họ và tên *</label>
            <input
              type="text"
              value={form.full_name}
              onChange={e => setForm({ ...form, full_name: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Email đăng nhập *</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Phân quyền Vai trò *</label>
            <select
              value={form.role}
              disabled={isSelf}
              onChange={e => setForm({ ...form, role: e.target.value as UserRole })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:bg-gray-100 dark:disabled:bg-slate-800/50 disabled:text-gray-500 dark:disabled:text-slate-500"
            >
              <option value={UserRole.TECHNICIAN}>Kỹ thuật viên (Sản xuất)</option>
              <option value={UserRole.RECEPTIONIST}>Lễ tân (Tiếp nhận & Giao nhận)</option>
              <option value={UserRole.MANAGER}>Quản lý Labo (Toàn quyền hệ thống)</option>
            </select>
            {isSelf && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                ⚠️ Không thể thay đổi vai trò của chính tài khoản bạn đang đăng nhập.
              </p>
            )}
          </div>

          {form.role === UserRole.TECHNICIAN && (
            <div>
              <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase block mb-1">
                Chuyên môn sản xuất (Chọn các khâu phụ trách)
              </label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {COMMON_SPECIALIZATIONS.map(spec => {
                  const selected = form.specializations.includes(spec);
                  return (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => toggleSpec(spec)}
                      className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition ${
                        selected
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-slate-300 border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-700'
                      }`}
                    >
                      {selected ? `✓ ${spec}` : `+ ${spec}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">
              Đổi mật khẩu mới (để trống nếu không đổi)
            </label>
            <input
              type="password"
              placeholder="Để trống nếu giữ nguyên mật khẩu cũ"
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              className="w-full mt-1 border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-gray-400 dark:placeholder-slate-500"
            />
            {form.password && form.password.length < 6 && (
              <p className="text-xs text-red-500 dark:text-red-400 mt-1">Mật khẩu mới phải có tối thiểu 6 ký tự</p>
            )}
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-slate-300 uppercase">Trạng thái tài khoản</label>
            <div className="mt-1 flex items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-700 dark:text-slate-300">
                <input
                  type="radio"
                  name="is_active"
                  checked={form.is_active === true}
                  disabled={isSelf}
                  onChange={() => setForm({ ...form, is_active: true })}
                  className="text-sky-600 focus:ring-sky-500"
                />
                Hoạt động
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-700 dark:text-slate-300">
                <input
                  type="radio"
                  name="is_active"
                  checked={form.is_active === false}
                  disabled={isSelf}
                  onChange={() => setForm({ ...form, is_active: false })}
                  className="text-red-600 focus:ring-red-500"
                />
                Khóa tài khoản
              </label>
            </div>
            {isSelf && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                ⚠️ Không thể tự khóa tài khoản của chính mình.
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ
          </button>
          <button
            onClick={handleSave}
            disabled={
              !form.full_name ||
              !form.email ||
              (form.password.length > 0 && form.password.length < 6) ||
              loading
            }
            className="flex-1 py-2.5 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700 disabled:opacity-50 transition"
          >
            {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Modal Xác Nhận Xóa / Vô Hiệu Hóa ──────────────────────────────────────────

function DeleteUserModal({ user, onClose, onConfirm, loading }: any) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-gray-100 dark:border-slate-800">
        <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/80 flex items-center justify-center text-red-600 dark:text-red-400 mx-auto mb-3">
          <Trash2 className="w-6 h-6" />
        </div>
        <h2 className="font-bold text-gray-800 dark:text-slate-100 text-lg text-center mb-1">Xác nhận xóa nhân viên</h2>
        <p className="text-gray-500 dark:text-slate-400 text-sm text-center mb-4">
          Bạn có chắc chắn muốn xóa nhân viên <span className="font-semibold text-gray-800 dark:text-slate-200">{user.full_name}</span> (
          <span className="font-mono text-xs">{user.email}</span>)?
        </p>

        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg p-3 text-xs text-amber-800 dark:text-amber-300 mb-5">
          ℹ️ Nếu nhân viên này đã có lịch sử tham gia đơn hàng hoặc công đoạn sản xuất, hệ thống sẽ tự động chuyển sang chế độ
          <strong> Vô hiệu hóa (Khóa tài khoản)</strong> để bảo toàn tính toàn vẹn dữ liệu.
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 py-2.5 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
          >
            Huỷ
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition"
          >
            {loading ? 'Đang xử lý...' : 'Xác nhận xóa'}
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { X, DollarSign, Calendar, FileText, User, HelpCircle, Percent } from 'lucide-react';
import { Loan, InterestType } from '../types';

interface LoanFormModalProps {
  loan: Loan | null; // If null, we are in Add mode. Otherwise Edit mode.
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    borrowerName: string;
    amount: number;
    interestRate: number;
    startDate: string;
    dueDate: string;
    interestType: InterestType;
    notes: string;
    status: 'active' | 'paid' | 'overdue';
  }) => void;
}

export default function LoanFormModal({ loan, isOpen, onClose, onSave }: LoanFormModalProps) {
  const [borrowerName, setBorrowerName] = useState('');
  const [amount, setAmount] = useState<number>(10000000); // Default 10M VND
  const [interestRate, setInterestRate] = useState<number>(1.5); // Default 1.5% per month
  const [startDate, setStartDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [dueDate, setDueDate] = useState('');
  const [interestType, setInterestType] = useState<InterestType>('simple');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'active' | 'paid' | 'overdue'>('active');

  useEffect(() => {
    if (loan) {
      setBorrowerName(loan.borrowerName);
      setAmount(loan.amount);
      setInterestRate(loan.interestRate);
      setStartDate(loan.startDate);
      setDueDate(loan.dueDate || '');
      setInterestType(loan.interestType);
      setNotes(loan.notes || '');
      setStatus(loan.status);
    } else {
      // Reset to default
      setBorrowerName('');
      setAmount(10000000);
      setInterestRate(1.5);
      setStartDate(new Date().toISOString().split('T')[0]);
      setDueDate('');
      setInterestType('simple');
      setNotes('');
      setStatus('active');
    }
  }, [loan, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowerName.trim()) {
      alert('Vui lòng nhập tên người vay');
      return;
    }
    if (amount <= 0) {
      alert('Số tiền vay phải lớn hơn 0');
      return;
    }
    if (interestRate < 0) {
      alert('Lãi suất không được âm');
      return;
    }
    if (!startDate) {
      alert('Vui lòng chọn ngày vay');
      return;
    }

    onSave({
      borrowerName: borrowerName.trim(),
      amount,
      interestRate,
      startDate,
      dueDate,
      interestType,
      notes: notes.trim(),
      status,
    });
  };

  // Quick select buttons for amount in VND
  const quickAmounts = [
    { label: '5 Triệu', value: 5000000 },
    { label: '10 Triệu', value: 10000000 },
    { label: '20 Triệu', value: 20000000 },
    { label: '50 Triệu', value: 50000000 },
    { label: '100 Triệu', value: 100000000 },
    { label: '500 Triệu', value: 500000000 },
  ];

  // Quick select buttons for interest rate
  const quickRates = [1.0, 1.5, 2.0, 2.5, 3.0, 5.0];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-slate-100 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-800">
              {loan ? 'Hiệu Chỉnh Hợp Đồng Vay' : 'Tạo Khoản Vay Mới'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {loan ? `Hợp đồng mã #${loan.id}` : 'Nhập thông tin người vay và thiết lập lãi suất'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Người Vay */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" /> Tên Người Vay *
            </label>
            <input
              type="text"
              required
              placeholder="Nhập họ tên đầy đủ..."
              value={borrowerName}
              onChange={(e) => setBorrowerName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 font-medium"
            />
          </div>

          {/* Số tiền vay */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Số Tiền Vay (VND) *
            </label>
            <div className="relative">
              <input
                type="number"
                required
                min="0"
                step="100000"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full pl-4 pr-12 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 font-mono font-semibold text-lg"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-sm">
                VND
              </span>
            </div>
            {/* Quick selections */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickAmounts.map((q) => (
                <button
                  key={q.value}
                  type="button"
                  onClick={() => setAmount(q.value)}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                    amount === q.value
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-medium'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lãi Suất và Kiểu Lãi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-slate-400" /> Lãi Suất Hàng Tháng (%) *
              </label>
              <input
                type="number"
                required
                min="0"
                max="50"
                step="0.1"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 font-mono font-medium"
              />
              {/* Quick selections */}
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {quickRates.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setInterestRate(r)}
                    className={`text-[10px] px-2 py-0.5 rounded border transition ${
                      interestRate === r
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700 font-medium'
                        : 'border-slate-100 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    {r}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400" /> Hình Thức Tính Lãi
              </label>
              <select
                value={interestType}
                onChange={(e) => setInterestType(e.target.value as InterestType)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800"
              >
                <option value="simple">Lãi đơn (Tính trên nợ gốc ổn định)</option>
                <option value="compound">Lãi kép (Lãi mẹ đẻ lãi con tháng)</option>
              </select>
            </div>
          </div>

          {/* Ngày Bắt Đầu & Ngày Hết Hạn */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Ngày Vay *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Ngày Hạn Trả (Tùy chọn)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 font-medium"
              />
            </div>
          </div>

          {/* Trạng thái nếu đương chỉ chỉnh sửa */}
          {loan && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Trạng Thái Hợp Đồng
              </label>
              <div className="flex gap-4">
                {['active', 'paid', 'overdue'].map((st) => (
                  <label key={st} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={status === st}
                      onChange={() => setStatus(st as any)}
                      className="text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                      {st === 'active' ? 'Đang vay' : st === 'paid' ? 'Đã trả xong' : 'Quá hạn'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Ghi Chú bổ sung */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" /> Ghi Chú & Thỏa Thuận
            </label>
            <textarea
              placeholder="Ví dụ: Giấy tờ thế chấp lái xe, thông tin liên lạc khẩn cấp..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 text-sm"
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-medium transition"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-md hover:shadow-lg flex items-center gap-2"
            >
              {loan ? 'Cập Nhật' : 'Lập Hợp Đồng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { X, Plus, Trash2, Receipt, Calendar, ArrowRight, User, DollarSign, Wallet, FileText, CheckCircle2, AlertTriangle, Printer, Clipboard, Check } from 'lucide-react';
import { Loan, PaymentLog } from '../types';
import { formatVND, formatDate, getCurrentPrincipal, getOutstandingInterest, getAccruedInterest, getDaysDifference, getMonthsElapsed, getNextMonthlyDueInfo } from '../utils';

interface LoanDetailsModalProps {
  loan: Loan | null;
  isOpen: boolean;
  onClose: () => void;
  onAddPayment: (loanId: string, payment: Omit<PaymentLog, 'id'>) => void;
  onDeletePayment: (loanId: string, paymentId: string) => void;
  systemDate: string;
}

export default function LoanDetailsModal({ loan, isOpen, onClose, onAddPayment, onDeletePayment, systemDate }: LoanDetailsModalProps) {
  const [payType, setPayType] = useState<'interest' | 'principal'>('interest');
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payDate, setPayDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [payNotes, setPayNotes] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !loan) return null;

  const currentPrincipal = getCurrentPrincipal(loan);
  const outstandingInterest = getOutstandingInterest(loan, systemDate);
  const accruedInterestToToday = getAccruedInterest(loan, systemDate);
  
  const totalPaidInterest = loan.payments
    .filter(p => p.type === 'interest')
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPaidPrincipal = loan.payments
    .filter(p => p.type === 'principal')
    .reduce((sum, p) => sum + p.amount, 0);

  const nextDueInfo = getNextMonthlyDueInfo(loan, systemDate);

  const handleAddPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (payAmount <= 0) {
      alert('Vui lòng nhập số tiền thanh toán hợp lệ');
      return;
    }
    if (!payDate) {
      alert('Vui lòng chọn ngày thanh toán');
      return;
    }

    if (payType === 'principal' && payAmount > currentPrincipal) {
      if (!confirm(`Số tiền trả gốc (${formatVND(payAmount)}) lớn hơn nợ gốc còn lại (${formatVND(currentPrincipal)}). Bạn có chắc chắn muốn ghi nhận không?`)) {
        return;
      }
    }

    onAddPayment(loan.id, {
      date: payDate,
      amount: payAmount,
      type: payType,
      notes: payNotes.trim()
    });

    // Reset input states
    setPayAmount(0);
    setPayNotes('');
  };

  // Helper to suggest paying full outstanding amount
  const suggestPayOutstanding = () => {
    if (payType === 'interest') {
      setPayAmount(outstandingInterest);
    } else {
      setPayAmount(currentPrincipal);
    }
  };

  const copyToClipboard = () => {
    const summaryText = `
=== BIÊN LAI CHI TIẾT KHOẢN VAY ===
Mã Vay: ${loan.id}
Người Vay: ${loan.borrowerName}
Ngày Bắt Đầu: ${formatDate(loan.startDate)}
Nợ Gốc Gốc: ${formatVND(loan.amount)}
Nợ Gốc Còn Lại: ${formatVND(currentPrincipal)}
Lãi Suất: ${loan.interestRate}%/tháng (${loan.interestType === 'compound' ? 'Lãi Kép' : 'Lãi Đơn'})
Tổng Lãi Phát Sinh (đến ${formatDate(systemDate)}): ${formatVND(accruedInterestToToday)}
Lãi Đã Thanh Toán: ${formatVND(totalPaidInterest)}
Lãi Còn Phải Đóng: ${formatVND(outstandingInterest)}
Lịch trình nộp lãi: ${nextDueInfo.label} (${nextDueInfo.daysLeft >= 0 ? `Còn ${nextDueInfo.daysLeft} ngày` : `Quá hạn ${Math.abs(nextDueInfo.daysLeft)} ngày`})
Ghi chú: ${loan.notes || 'Trống'}
===================================
    `;
    navigator.clipboard.writeText(summaryText.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-100 overflow-hidden my-4 flex flex-col max-h-[90vh]">
        
        {/* Header toolbar */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${loan.status === 'paid' ? 'bg-emerald-50 text-emerald-600' : loan.status === 'overdue' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'}`}>
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                Chi Tiết Sổ Nợ: {loan.borrowerName}
                <span className={`inline-flex items-center text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  loan.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                  loan.status === 'overdue' ? 'bg-rose-100 text-rose-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {loan.status === 'paid' ? 'Đã thanh toán đủ' :
                   loan.status === 'overdue' ? 'Hoạt động & Quá hạn' : 'Đang vay nợ'}
                </span>
              </h3>
              <p className="text-xs text-slate-500">Mã hợp đồng: {loan.id} • Ngày đối chiếu hiện tại: {formatDate(systemDate)}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={copyToClipboard}
              title="Sao chép tóm tắt thông tin gửi khách hàng"
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Clipboard className="w-3.5 h-3.5" />}
              {copied ? 'Đã sao chép' : 'Sao chép nhanh'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Outer scrollable viewport split on desktop */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Section 1: Financial Cards Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-100">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">Khoản Gốc Ban Đầu</span>
              <p className="text-lg font-extrabold text-slate-850 font-mono mt-0.5">{formatVND(loan.amount)}</p>
              <span className="text-[10px] text-slate-400 block mt-1">Từ ngày {formatDate(loan.startDate)}</span>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-100/50">
              <span className="text-xs font-semibold text-indigo-700 uppercase tracking-wide">Dư Nợ Gốc Hiện Tại</span>
              <p className="text-lg font-extrabold text-indigo-950 font-mono mt-0.5">{formatVND(currentPrincipal)}</p>
              <span className="text-[10px] text-indigo-600/70 block mt-1">Đã trả gốc: {formatVND(totalPaidPrincipal)}</span>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/40 border border-emerald-100/50">
              <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Lại Đến Kỳ Phải Đóng</span>
              <p className="text-lg font-extrabold text-emerald-950 font-mono mt-0.5">{formatVND(outstandingInterest)}</p>
              <span className="text-[10px] text-emerald-600/70 block mt-1">Lũy kế sinh: {formatVND(accruedInterestToToday)}</span>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100/50">
              <span className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Lãi Suất & Kỳ Hạn</span>
              <p className="text-base font-extrabold text-amber-950 mt-0.5">
                {loan.interestRate}% / Tháng
              </p>
              <span className="text-[10px] text-slate-500 block mt-1">
                {loan.interestType === 'compound' ? 'Lãi kép tự nhập' : 'Lãi đơn theo tháng'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Section 2: Timeline or Actions - LEFT SIDE (7/12 stats) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Reminder Warning */}
              <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 flex gap-3 text-sm text-slate-600">
                <Calendar className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-slate-800">Lịch Trình Đóng Lãi Kỳ Tiếp Theo</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {nextDueInfo.label}: <strong className="text-emerald-700">{formatDate(nextDueInfo.dueDateStr)}</strong> 
                    {' '}({nextDueInfo.daysLeft > 0 
                      ? `còn ${nextDueInfo.daysLeft} ngày` 
                      : nextDueInfo.daysLeft === 0 
                      ? 'đúng ngày hôm nay!' 
                      : `quá hạn ${Math.abs(nextDueInfo.daysLeft)} ngày`
                    }).
                  </p>
                  {loan.dueDate && (
                    <p className="text-xs text-slate-500 mt-1">
                      Hợp đồng đến hạn đóng gốc dứt điểm vào: <strong className="text-indigo-850">{formatDate(loan.dueDate)}</strong>.
                    </p>
                  )}
                </div>
              </div>

              {/* Loan Details Specifications block */}
              <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600">Thông Tin Khế Ước Chi Tiết</h4>
                </div>
                <div className="p-4 grid grid-cols-2 gap-y-3.5 gap-x-4 text-xs text-slate-700">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Phương thức tính lãi</span>
                    <strong className="text-slate-800 text-sm">
                      {loan.interestType === 'compound' ? 'Lãi mẹ đẻ lãi con (Lãi kép)' : 'Lãi đơn cố định'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Thời gian cho vay</span>
                    <strong className="text-slate-800 text-sm">{formatDate(loan.startDate)} → {loan.dueDate ? formatDate(loan.dueDate) : 'Không kỳ hạn'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Thời gian đã trôi qua</span>
                    <strong className="text-slate-800 text-sm">
                      {Math.floor(getMonthsElapsed(loan.startDate, systemDate))} tháng {Math.round((getMonthsElapsed(loan.startDate, systemDate) % 1) * 30.4)} ngày
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Ghi chú bổ sung</span>
                    <span className="text-slate-800 italic">{loan.notes || 'Không có ghi chú đặc biệt.'}</span>
                  </div>
                </div>
              </div>

              {/* Payment History Log */}
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-400" /> Nhật Ký Đóng Lãi & Trả Gốc ({loan.payments.length})
                </h4>
                
                {loan.payments.length === 0 ? (
                  <div className="p-8 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                    Chưa có bất kỳ lịch sử giao dịch thanh toán nào đối với khoản vay này.
                  </div>
                ) : (
                  <div className="border border-slate-100 rounded-xl overflow-hidden divide-y divide-slate-50 bg-white max-h-56 overflow-y-auto">
                    {loan.payments.map((payment) => (
                      <div key={payment.id} className="p-3.5 text-xs hover:bg-slate-50/50 transition flex items-center justify-between gap-3">
                        <div className="flex gap-2.5 items-start">
                          <span className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${
                            payment.type === 'interest' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                          }`}>
                            {payment.type === 'interest' ? 'TRẢ LÃI' : 'TRẢ GỐC'}
                          </span>
                          <div>
                            <p className="font-bold text-slate-800 font-mono text-xs">{formatVND(payment.amount)}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Ngày thu: {formatDate(payment.date)} {payment.notes && `• ${payment.notes}`}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => onDeletePayment(loan.id, payment.id)}
                          title="Xóa biên lai này"
                          className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Section 3: Add Income/Payment Form - RIGHT SIDE (5/12 side) */}
            <div className="lg:col-span-5 bg-slate-50/50 border border-slate-100 rounded-2xl p-5 self-start">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 mb-3.5 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-emerald-600" /> Ghi Nhận Thanh Toán Mới
              </h4>
              
              <form onSubmit={handleAddPaymentSubmit} className="space-y-4">
                
                {/* Type toggle */}
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">Loại Hình Giao Dịch</span>
                  <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPayType('interest')}
                      className={`py-1.5 rounded-md text-xs font-semibold transition ${
                        payType === 'interest'
                          ? 'bg-white shadow-xs text-emerald-800'
                          : 'text-slate-650 hover:text-slate-800'
                      }`}
                    >
                      Người vay trả lãi
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayType('principal')}
                      className={`py-1.5 rounded-md text-xs font-semibold transition ${
                        payType === 'principal'
                          ? 'bg-white shadow-xs text-indigo-850'
                          : 'text-slate-650 hover:text-slate-850'
                      }`}
                    >
                      Người vay trả gốc
                    </button>
                  </div>
                </div>

                {/* Amount to Pay */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-[10px] uppercase font-bold text-slate-450 tracking-wider">Số Tiền Thu Được (VND) *</label>
                    <button
                      type="button"
                      onClick={suggestPayOutstanding}
                      className="text-[10px] font-bold text-emerald-700 hover:underline"
                    >
                      Điền đủ ({payType === 'interest' ? formatVND(outstandingInterest) : formatVND(currentPrincipal)})
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type="number"
                      required
                      min="1000"
                      step="1000"
                      value={payAmount || ''}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      placeholder="0 VND"
                      className="w-full pl-4 pr-12 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 font-mono font-semibold"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">VND</span>
                  </div>
                </div>

                {/* Quick amount suggest sliders */}
                <div className="flex gap-1 flex-wrap">
                  {[500000, 1000000, 2000000, 5000000, 10000000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setPayAmount(v)}
                      className="text-[10px] bg-white border border-slate-200 px-2.5 py-1 rounded hover:bg-slate-50 text-slate-700 font-mono"
                    >
                      +{formatVND(v).replace(' ₫','')}
                    </button>
                  ))}
                </div>

                {/* Date of payment */}
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">Ngày Thanh Toán *</label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 text-xs font-semibold"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">Ghi Chú Giao Dịch</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Đóng qua chuyển khoản MB Bank, mặt đối mặt..."
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    className="w-full px-4 py-2 rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition text-slate-800 text-xs"
                  />
                </div>

                {/* Trigger add */}
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition shadow-md hover:shadow-lg flex items-center justify-center gap-1.5 uppercase tracking-wider"
                >
                  <Plus className="w-4 h-4" /> Xác nhận & Đóng biên lai
                </button>
              </form>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 shrink-0 flex justify-between items-center text-xs text-slate-400">
          <span>* Các chỉ số lãi phát sinh mang tính tham khảo cực kỳ chính xác dựa theo thời gian thực đối chiếu.</span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-slate-200 hover:bg-slate-350 text-slate-700 font-bold transition"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}

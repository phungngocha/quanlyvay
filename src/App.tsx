import React, { useState, useEffect } from 'react';
import { 
  Search, Plus, Trash2, Edit3, TrendingUp, Coins, Clock, 
  AlertCircle, Calendar, ArrowUpRight, Download, Upload, 
  Info, ChevronRight, CheckCircle2, User, Phone, PhoneCall, 
  RefreshCw, DollarSign, Wallet2, Sparkles, BookOpen, AlertOctagon, HelpCircle
} from 'lucide-react';
import { Loan, PaymentLog } from './types';
import { 
  formatVND, formatDate, calculateSummaryStats, getOutstandingInterest, 
  getCurrentPrincipal, getAccruedInterest, getMonthsElapsed, 
  getNextMonthlyDueInfo, getDaysDifference, MOCK_LOANS 
} from './utils';

import LoanFormModal from './components/LoanFormModal';
import LoanDetailsModal from './components/LoanDetailsModal';
import InterestSimulator from './components/InterestSimulator';

export default function App() {
  // Primary state
  const [loans, setLoans] = useState<Loan[]>(() => {
    const saved = localStorage.getItem('loan-manager-data');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved loans, reverting to sample data', e);
      }
    }
    return MOCK_LOANS;
  });

  // Date for auditing and interest calculations (defaults to current date, or let user simulate)
  const [systemDate, setSystemDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'overdue' | 'paid'>('all');
  const [sortBy, setSortBy] = useState<'startDate' | 'amount' | 'borrowerName' | 'outstanding'>('startDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal open states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);

  // Sync back to local storage
  useEffect(() => {
    localStorage.setItem('loan-manager-data', JSON.stringify(loans));
  }, [loans]);

  // Handle adding or updating a loan
  const handleSaveLoan = (loanData: any) => {
    if (editingLoan) {
      // Edit Mode
      setLoans(prev => prev.map(l => {
        if (l.id === editingLoan.id) {
          return {
            ...l,
            ...loanData,
            // Recompute dynamic status in case dates changed
            status: loanData.status,
          };
        }
        return l;
      }));
      setEditingLoan(null);
    } else {
      // Create Mode
      const newLoan: Loan = {
        id: `l-${Date.now()}`,
        borrowerId: `b-${Date.now()}`,
        payments: [],
        ...loanData,
      };
      setLoans(prev => [newLoan, ...prev]);
    }
    setIsFormOpen(false);
  };

  // Delete a loan entirely
  const handleDeleteLoan = (loanId: string, name: string) => {
    if (confirm(`Bạn chắc chắn muốn xóa vĩnh viễn sổ nợ của "${name}"?\nMọi giao dịch và nhật ký thanh toán sẽ bị xoá bỏ hoàn toàn và không thể khôi phục.`)) {
      setLoans(prev => prev.filter(l => l.id !== loanId));
      if (selectedLoan?.id === loanId) {
        setIsDetailsOpen(false);
        setSelectedLoan(null);
      }
    }
  };

  // Add a payment log to a loan
  const handleAddPayment = (loanId: string, paymentData: Omit<PaymentLog, 'id'>) => {
    const newPayment: PaymentLog = {
      id: `p-${Date.now()}`,
      ...paymentData
    };

    setLoans(prev => prev.map(l => {
      if (l.id === loanId) {
        const updatedPayments = [...l.payments, newPayment];
        
        // Re-calculate balance to check if fully paid
        const totalPaidPrincipal = updatedPayments
          .filter(p => p.type === 'principal')
          .reduce((sum, p) => sum + p.amount, 0);

        const currentPrincipal = Math.max(0, l.amount - totalPaidPrincipal);
        
        // Auto mark as paid if principal is settled
        let isPaidDone = currentPrincipal <= 0;

        return {
          ...l,
          payments: updatedPayments,
          status: isPaidDone ? 'paid' : l.status === 'paid' ? 'active' : l.status
        };
      }
      return l;
    }));

    // Update opened detail view reference
    setSelectedLoan(prev => {
      if (prev && prev.id === loanId) {
        const updatedPayments = [...prev.payments, newPayment];
        const totalPaidPrincipal = updatedPayments
          .filter(p => p.type === 'principal')
          .reduce((sum, p) => sum + p.amount, 0);
        const currentPrincipal = Math.max(0, prev.amount - totalPaidPrincipal);
        return {
          ...prev,
          payments: updatedPayments,
          status: currentPrincipal <= 0 ? 'paid' : prev.status === 'paid' ? 'active' : prev.status
        };
      }
      return prev;
    });
  };

  // Delete a payment log
  const handleDeletePayment = (loanId: string, paymentId: string) => {
    if (!confirm('Bạn có muốn xóa biên bản thanh toán này không? Điều này sẽ trả lại trạng thái số nợ ban đầu.')) {
      return;
    }

    setLoans(prev => prev.map(l => {
      if (l.id === loanId) {
        const updatedPayments = l.payments.filter(p => p.id !== paymentId);
        
        // Check if now unpaid
        const totalPaidPrincipal = updatedPayments
          .filter(p => p.type === 'principal')
          .reduce((sum, p) => sum + p.amount, 0);
        const currentPrincipal = Math.max(0, l.amount - totalPaidPrincipal);

        return {
          ...l,
          payments: updatedPayments,
          status: currentPrincipal > 0 && l.status === 'paid' ? 'active' : l.status
        };
      }
      return l;
    }));

    setSelectedLoan(prev => {
      if (prev && prev.id === loanId) {
        const updatedPayments = prev.payments.filter(p => p.id !== paymentId);
        const totalPaidPrincipal = updatedPayments
          .filter(p => p.type === 'principal')
          .reduce((sum, p) => sum + p.amount, 0);
        const currentPrincipal = Math.max(0, prev.amount - totalPaidPrincipal);
        return {
          ...prev,
          payments: updatedPayments,
          status: currentPrincipal > 0 && prev.status === 'paid' ? 'active' : prev.status
        };
      }
      return prev;
    });
  };

  // Reset to initial mock database to test
  const handleResetData = () => {
    if (confirm('Bạn có chắc chắn muốn cài đặt lại ứng dụng về cơ sở dữ liệu mẫu ban đầu? Toàn bộ các hợp đồng vay bổ sung sẽ mất.')) {
      setLoans(MOCK_LOANS);
      setSystemDate(new Date().toISOString().split('T')[0]);
    }
  };

  // Export JSON Backup
  const handleExportBackup = () => {
    const dataStr = JSON.stringify(loans, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sổ-nợ-quản-lý-vay-${systemDate}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON Backup
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          // simple validation
          if (parsed.length > 0 && 'borrowerName' in parsed[0] && 'amount' in parsed[0]) {
            setLoans(parsed);
            alert(`Nạp phục hồi dữ liệu thành công! Đã nạp ${parsed.length} hợp đồng vay.`);
          } else {
            alert('File sao lưu sai định dạng cấu trúc dữ liệu!');
          }
        } else {
          alert('Dữ liệu sao lưu không hợp lệ!');
        }
      } catch (err) {
        alert('Có lỗi xảy ra khi đọc tệp sao lưu!');
      }
    };
    reader.readAsText(file);
  };

  // Computed summary stats
  const stats = calculateSummaryStats(loans, systemDate);

  // Filter & Sort list of loans
  const filteredLoans = loans.filter(loan => {
    // 1. Search filter
    const searchLower = searchTerm.toLowerCase();
    const matchSearch = 
      loan.borrowerName.toLowerCase().includes(searchLower) ||
      (loan.notes && loan.notes.toLowerCase().includes(searchLower)) ||
      loan.id.toLowerCase().includes(searchLower);

    if (!matchSearch) return false;

    // 2. Status filter
    const isOverdue = loan.dueDate && new Date(loan.dueDate) < new Date(systemDate);
    if (statusFilter === 'all') return true;
    if (statusFilter === 'paid') return loan.status === 'paid';
    if (statusFilter === 'overdue') return loan.status === 'overdue' || (loan.status !== 'paid' && isOverdue);
    if (statusFilter === 'active') return loan.status === 'active' && !isOverdue;

    return true;
  });

  // Sort logic
  const sortedLoans = [...filteredLoans].sort((a, b) => {
    let comparison = 0;
    if (sortBy === 'startDate') {
      comparison = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    } else if (sortBy === 'amount') {
      comparison = a.amount - b.amount;
    } else if (sortBy === 'borrowerName') {
      comparison = a.borrowerName.localeCompare(b.borrowerName);
    } else if (sortBy === 'outstanding') {
      const outA = getCurrentPrincipal(a) + getOutstandingInterest(a, systemDate);
      const outB = getCurrentPrincipal(b) + getOutstandingInterest(b, systemDate);
      comparison = outA - outB;
    }

    return sortOrder === 'asc' ? comparison : -comparison;
  });

  // Highlighted Due Soon & Overdue Reminders
  const activeLoans = loans.filter(l => l.status !== 'paid');
  
  const overdueReminders = activeLoans.filter(loan => {
    return loan.dueDate && new Date(loan.dueDate) < new Date(systemDate);
  });

  const dueSoonReminders = activeLoans.filter(loan => {
    const nextDue = getNextMonthlyDueInfo(loan, systemDate);
    // filter loans whose interest day is in 0-5 days
    return nextDue.daysLeft >= 0 && nextDue.daysLeft <= 5;
  });

  return (
    <div id="app" className="min-h-screen bg-slate-50 text-slate-800 pb-16 antialiased font-sans">
      
      {/* Mini App Bar (Top Header Navigation) */}
      <nav id="navbar" className="bg-white border-b border-slate-100 sticky top-0 z-40 px-6 py-4 shadow-xs">
        <div id="nav-container" className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-200">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                Quản Lý Cho Vay <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-bold">Pro</span>
              </h1>
              <p className="text-xs text-slate-500">Sổ bưu điện kế toán nợ, theo dõi thu lãi & nhắc ngày đến hạn</p>
            </div>
          </div>

          {/* Simulation System Date Picker */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-100 p-2 rounded-xl border border-slate-200/50">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-bold px-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              Ngày Đối Chiếu:
            </div>
            <input
              type="date"
              title="Thay đổi ngày này để đi trước tương lai và xem lãi phát sinh nhân lên!"
              value={systemDate}
              onChange={(e) => setSystemDate(e.target.value)}
              className="bg-white px-3 py-1 text-xs border border-slate-300 rounded-lg text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              onClick={() => setSystemDate(new Date().toISOString().split('T')[0])}
              title="Đặt lại về ngày hôm nay"
              className="p-1 hover:bg-slate-200 rounded-md text-slate-500 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        
        {/* Row 1: Key Auditing Stats row */}
        <section id="stats-dashboard" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Gốc Đang Cho Vay</span>
              <p className="text-lg sm:text-xl font-black text-slate-900 font-mono mt-0.5">{formatVND(stats.totalActivePrincipal)}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Hiện có {loans.filter(l => l.status !== 'paid').length} khoản vay hoạt động</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
            <div className="p-3 bg-teal-50 text-teal-600 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Lãi Đã Thu Về</span>
              <p className="text-lg sm:text-xl font-black text-slate-900 font-mono mt-0.5">{formatVND(stats.totalPaidInterest)}</p>
              <span className="text-[10px] text-emerald-600 font-medium mt-1 block">Lãi kỳ vọng chưa thu: {formatVND(stats.totalActiveInterestExpected)}</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Wallet2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Tổng Gốc Đã Thu Hồi</span>
              <p className="text-lg sm:text-xl font-black text-slate-900 font-mono mt-0.5">{formatVND(stats.totalPaidPrincipal)}</p>
              <span className="text-[10px] text-slate-400 mt-1 block">Đã thanh toán dứt điểm {loans.filter(l => l.status === 'paid').length} hợp đồng</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-xs flex items-start gap-4">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-xl">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Trễ Hạn & Sắp Đến Hạn</span>
              <p className="text-lg sm:text-xl font-black text-rose-700 font-mono mt-0.5">
                {stats.overdueCount} Quá hạn / {stats.dueSoonCount} Sắp đến hạn
              </p>
              <span className="text-[10px] text-slate-400 mt-1 block">Yêu cầu liên hệ nhắc đóng lãi gấp</span>
            </div>
          </div>

        </section>

        {/* Row 2: Reminders Window & Fast Action Board - "NHẮC NHỚ NGÀY ĐẾN HẠN" */}
        <section id="reminders-panel" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Box A: Overdue Reminders (Hợp đồng quá hạn) */}
          <div className="bg-white rounded-2xl border border-rose-100 overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-role-800 text-rose-800 flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-rose-600 animate-bounce" /> Cảnh Báo Khoản Vay Quá Kỳ Hạn ({overdueReminders.length})
              </h3>
              <span className="text-[10px] bg-rose-100 text-rose-850 px-2 py-0.5 rounded-full font-bold">Cấp bách</span>
            </div>
            <div className="p-4 divide-y divide-slate-150/50 max-h-48 overflow-y-auto">
              {overdueReminders.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Tuyệt vời! Hiện tại không có khoản vay nào bị trễ thời hạn hoàn trả gốc cốt lõi.
                </div>
              ) : (
                overdueReminders.map(loan => {
                  const daysLate = loan.dueDate ? getDaysDifference(loan.dueDate, systemDate) : 0;
                  return (
                    <div key={loan.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{loan.borrowerName}</p>
                        <p className="text-slate-450 text-[10px]">
                          Vay <span className="font-semibold">{formatVND(loan.amount)}</span> • Trễ <strong className="text-rose-600 font-extrabold">{daysLate} ngày</strong> (Hạn chót: {formatDate(loan.dueDate!)})
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedLoan(loan);
                          setIsDetailsOpen(true);
                        }}
                        className="px-2.5 py-1 bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 rounded-lg transition text-[11px] flex items-center gap-0.5"
                      >
                        Thu nợ <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Box B: Due Soon Reminders (Nhắc nhớ ngày đóng lãi tháng tiếp theo trong 5 ngày tới) */}
          <div className="bg-white rounded-2xl border border-amber-100 overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 bg-amber-50 border-b border-amber-100 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-amber-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-600" /> Nhắc Nhở Ngày Đến Kỳ Đóng Lãi Hàng Tháng ({dueSoonReminders.length})
              </h3>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">Kỳ hạn 5 ngày</span>
            </div>
            <div className="p-4 divide-y divide-slate-150/50 max-h-48 overflow-y-auto">
              {dueSoonReminders.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  Không có kỳ đóng lãi hàng tháng nào sắp đến hạn trong vòng 5 ngày tới.
                </div>
              ) : (
                dueSoonReminders.map(loan => {
                  const info = getNextMonthlyDueInfo(loan, systemDate);
                  const interestToPay = getOutstandingInterest(loan, systemDate);
                  return (
                    <div key={loan.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{loan.borrowerName}</p>
                        <p className="text-slate-450 text-[10px]">
                          Phải đóng lãi: <strong className="text-slate-700 font-bold">{formatVND(interestToPay || (loan.amount * loan.interestRate / 100))}</strong> • {info.daysLeft === 0 ? <span className="text-amber-600 font-bold">Đến hạn hôm nay!</span> : `còn ${info.daysLeft} ngày là tới hạn`} (Ngày {formatDate(info.dueDateStr)})
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedLoan(loan);
                          setIsDetailsOpen(true);
                        }}
                        className="px-2.5 py-1 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 rounded-lg transition text-[11px] flex items-center gap-0.5"
                      >
                        Sổ lãi <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </section>

        {/* Row 3: Main Borrower Database & Loan List with Advanced Filtering */}
        <section id="borrowers-database" className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          
          {/* Database Toolbar Search Filters */}
          <div className="p-6 border-b border-slate-100 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="font-black text-slate-900 text-lg flex items-center gap-1.5">
                  <BookOpen className="w-5 h-5 text-emerald-600" /> Sổ Theo Dõi Cho Vay Chi Tiết ({sortedLoans.length})
                </h3>
                <p className="text-xs text-slate-500">Tìm kiếm, lọc danh sách người vay nợ và cập nhật biên lai dòng tiền.</p>
              </div>

              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2">
                
                {/* Backup Actions */}
                <div className="flex items-center gap-1.5 border border-slate-150 rounded-xl p-1 bg-slate-50">
                  <button
                    onClick={handleExportBackup}
                    title="Xuất file sao lưu nợ ra ổ cứng máy tính (.json)"
                    className="p-1 px-2 text-[10px] font-bold text-slate-600 hover:text-slate-900 transition flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" /> Tẩy Sao Lưu
                  </button>

                  <label className="p-1 px-2 text-[10px] font-bold text-slate-600 hover:text-slate-900 transition flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3 h-3" /> Nhập Bản Lưu
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportBackup}
                      className="hidden"
                    />
                  </label>
                </div>

                <button
                  onClick={handleResetData}
                  title="Cài lại ứng dụng về trạng thái mẫu ban đầu"
                  className="px-3 py-1.5 hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Mẫu
                </button>

                {/* Add New Loan Button */}
                <button
                  onClick={() => {
                    setEditingLoan(null);
                    setIsFormOpen(true);
                  }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-100 hover:shadow-lg transition flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> THÊM KHOẢN VAY MỚI
                </button>
              </div>
            </div>

            {/* Inputs & Sorting Selection Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
              
              {/* Search text */}
              <div className="sm:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm người vay, ghi chú hoặc mã số..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-xs transition placeholder-slate-400"
                />
              </div>

              {/* Sort by */}
              <div className="sm:col-span-3 flex gap-1 items-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase shrink-0 whitespace-nowrap">Xếp theo:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 bg-white"
                >
                  <option value="startDate">Ngày bắt đầu</option>
                  <option value="amount">Số tiền vay gốc</option>
                  <option value="borrowerName">Họ tên A-Z</option>
                  <option value="outstanding">Tổng nợ chưa hoàn</option>
                </select>
              </div>

              {/* Sort Order asc/desc trigger */}
              <div className="sm:col-span-1">
                <button
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="w-full py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold rounded-xl text-slate-700 transition"
                >
                  {sortOrder === 'asc' ? 'Tăng ▲' : 'Giảm ▼'}
                </button>
              </div>

              {/* Status Filter Buttons */}
              <div className="sm:col-span-3 flex bg-slate-100 p-1 rounded-xl border border-slate-150">
                {(['all', 'active', 'overdue', 'paid'] as const).map(f => {
                  const label = f === 'all' ? 'Tất cả' : f === 'active' ? 'Đang vay' : f === 'overdue' ? 'Quá hạn' : 'Đã trả';
                  return (
                    <button
                      key={f}
                      onClick={() => setStatusFilter(f)}
                      className={`flex-1 text-[10px] font-bold py-1 px-1 rounded-lg transition ${
                        statusFilter === f
                          ? 'bg-white shadow-xs text-slate-800'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

            </div>
          </div>

          {/* Table list view */}
          <div className="overflow-x-auto">
            {sortedLoans.length === 0 ? (
              <div className="text-center py-16 text-slate-400 space-y-2">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm">Không tìm thấy bất kỳ hồ sơ vay nào phù hợp với yêu cầu lọc.</p>
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                  className="text-xs text-emerald-600 hover:underline font-semibold"
                >
                  Reset bộ lọc hiển thị
                </button>
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50 text-slate-450 text-[10px] uppercase font-extrabold tracking-wider border-b border-slate-100">
                    <th className="py-4 px-6">Họ Tên & Ghi chú</th>
                    <th className="py-4 px-4 text-right">Số Vay Gốc</th>
                    <th className="py-4 px-4 text-right">Dư Nợ Hiện Tại (Gốc)</th>
                    <th className="py-4 px-4">Lãi suất tháng (Kỳ vay)</th>
                    <th className="py-4 px-4 text-right">Lãi Tính Lũy</th>
                    <th className="py-4 px-4 text-right">Lãi Chưa Thu</th>
                    <th className="py-4 px-4 text-center">Tình Trạng</th>
                    <th className="py-4 px-6 text-right">Hành Động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {sortedLoans.map(loan => {
                    const currentPrincipal = getCurrentPrincipal(loan);
                    const outstandingInterest = getOutstandingInterest(loan, systemDate);
                    const accruedInterestToToday = getAccruedInterest(loan, systemDate);
                    const isLoanOverdue = loan.dueDate && new Date(loan.dueDate) < new Date(systemDate);
                    const isFullyPaid = loan.status === 'paid';

                    const paidInterest = loan.payments
                      .filter(p => p.type === 'interest')
                      .reduce((sum, p) => sum + p.amount, 0);

                    return (
                      <tr 
                        key={loan.id} 
                        className={`hover:bg-slate-50/70 transition ${
                          isFullyPaid ? 'opacity-70 bg-emerald-50/10' : 
                          isLoanOverdue ? 'bg-red-50/10' : ''
                        }`}
                      >
                        {/* Name & ID */}
                        <td className="py-4 px-6">
                          <div>
                            <span onClick={() => { setSelectedLoan(loan); setIsDetailsOpen(true); }} className="font-extrabold text-slate-850 hover:text-emerald-700 hover:underline cursor-pointer text-sm block">
                              {loan.borrowerName}
                            </span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">mã: {loan.id}</span>
                            {loan.notes && (
                              <p className="text-[10px] text-slate-500 italic mt-1 line-clamp-1 max-w-[200px]" title={loan.notes}>
                                “{loan.notes}”
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Orig sum */}
                        <td className="py-4 px-4 text-right font-mono font-bold text-slate-705">
                          {formatVND(loan.amount)}
                        </td>

                        {/* Curr remaining principal */}
                        <td className="py-4 px-4 text-right font-mono font-extrabold text-indigo-950">
                          {formatVND(currentPrincipal)}
                        </td>

                        {/* Rate and start date */}
                        <td className="py-4 px-4">
                          <div>
                            <span className="font-semibold text-slate-800 block text-xs">
                              {loan.interestRate}%/tháng <span className="font-normal text-[10px] text-slate-500">({loan.interestType === 'compound' ? 'Lãi Kép' : 'Lãi Đơn'})</span>
                            </span>
                            <span className="text-[10px] text-slate-450 block mt-0.5">
                              {formatDate(loan.startDate)} → {loan.dueDate ? formatDate(loan.dueDate) : 'Không có hạn chót'}
                            </span>
                          </div>
                        </td>

                        {/* Calculated total accrued interest */}
                        <td className="py-4 px-4 text-right font-mono text-xs font-semibold text-slate-600">
                          {formatVND(accruedInterestToToday)}
                          <span className="text-[9px] text-slate-400 block mt-0.5" title="Tổng số tiền lãi khách đã đóng qua lịch sử">Đã đóng: {formatVND(paidInterest)}</span>
                        </td>

                        {/* Outstanding remains (Interest unpaid) */}
                        <td className="py-4 px-4 text-right font-mono font-bold text-emerald-800">
                          {outstandingInterest > 0 ? (
                            <span>{formatVND(outstandingInterest)}</span>
                          ) : (
                            <span className="text-slate-400 text-[11px] font-normal">Sạch phí lãi</span>
                          )}
                        </td>

                        {/* Status Tag */}
                        <td className="py-4 px-4 text-center">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            isFullyPaid ? 'bg-emerald-100 text-emerald-800' :
                            isLoanOverdue ? 'bg-rose-100 text-rose-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              isFullyPaid ? 'bg-emerald-600' :
                              isLoanOverdue ? 'bg-rose-600 animate-ping' :
                              'bg-blue-600'
                            }`} />
                            {isFullyPaid ? 'Đã thu xong' :
                             isLoanOverdue ? 'Quá kỳ hạn trả' : 'Đang vay nợ'}
                          </span>
                        </td>

                        {/* Action buttons */}
                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedLoan(loan);
                                setIsDetailsOpen(true);
                              }}
                              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg text-[11px] transition flex items-center gap-1 shadow-sm"
                            >
                              Sổ tiết & Thu nợ
                            </button>
                            <button
                              onClick={() => {
                                setEditingLoan(loan);
                                setIsFormOpen(true);
                              }}
                              title="Hiệu chỉnh các điều khoản vay"
                              className="p-1 px-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-100 rounded-lg transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteLoan(loan.id, loan.borrowerName)}
                              title="Xóa hồ sơ cho vay"
                              className="p-1 px-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-100 rounded-lg transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Quick Informational Tip Box */}
          <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p>
              <strong>Mẹo quản trị:</strong> Bạn có thể dễ dàng thay đổi <strong>Ngày đối chiếu</strong> ở hộp thoại phía trên góc phải để xem trước hệ thống tự động nhảy gốc lãi nợ trong tương lai. Lãi suất đơn tính theo chu kỳ tháng nợ gốc thực; lãi suất kép nâng gộp lãi mẹ hàng tháng tăng dần.
            </p>
          </div>

        </section>

        {/* Row 4: Simulator sandbox component embedded natively */}
        <section id="simulator-sandbox">
          <InterestSimulator />
        </section>

      </main>

      {/* Floating System Summary Sticky Footer */}
      <footer className="mt-16 py-6 border-t border-slate-200 bg-white text-slate-400 text-xs text-center">
        <p>© 2026 Sổ Quản Lý Cho Vay Cá Nhân • An toàn dữ liệu ngoại tuyến (Offline-First Storage)</p>
      </footer>

      {/* MODALS REGISTRY */}
      <LoanFormModal
        loan={editingLoan}
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingLoan(null);
        }}
        onSave={handleSaveLoan}
      />

      <LoanDetailsModal
        loan={selectedLoan}
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedLoan(null);
        }}
        onAddPayment={handleAddPayment}
        onDeletePayment={handleDeletePayment}
        systemDate={systemDate}
      />

    </div>
  );
}

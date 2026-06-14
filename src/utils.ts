import { Loan, PaymentLog, InterestType } from './types';

/**
 * Formats a number as Vietnamese Dong currency
 */
export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Formats a date string into a localized Vietnamese format (e.g., "15 Th06, 2026")
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Calculates differences in days between two date strings
 */
export function getDaysDifference(dateStr1: string, dateStr2: string): number {
  const date1 = new Date(dateStr1);
  const date2 = new Date(dateStr2);
  // Reset hours to align with calendar days
  date1.setHours(0, 0, 0, 0);
  date2.setHours(0, 0, 0, 0);
  const diffTime = Math.abs(date2.getTime() - date1.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Calculates fractional months elapsed between start date and target date
 */
export function getMonthsElapsed(startDateStr: string, targetDateStr: string): number {
  const start = new Date(startDateStr);
  const target = new Date(targetDateStr);
  
  if (target < start) return 0;
  
  // Calculate exact days
  const diffTime = target.getTime() - start.getTime();
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  
  // Return months (approx 30.4 days per month)
  return diffDays / 30.417;
}

/**
 * Calculates current principal of a loan by subtracting paid principal logs
 */
export function getCurrentPrincipal(loan: Loan): number {
  const paidPrincipal = loan.payments
    .filter(p => p.type === 'principal')
    .reduce((sum, p) => sum + p.amount, 0);
  return Math.max(0, loan.amount - paidPrincipal);
}

/**
 * Calculates current accrued interest (lãi phát sinh) to today,
 * based on the remaining principal and interest rate.
 */
export function getAccruedInterest(loan: Loan, toDateStr: string): number {
  if (loan.status === 'paid') return 0;
  
  const start = new Date(loan.startDate);
  const end = new Date(toDateStr);
  if (end <= start) return 0;

  const currentPrincipal = getCurrentPrincipal(loan);
  if (currentPrincipal === 0) return 0;

  const months = getMonthsElapsed(loan.startDate, toDateStr);
  const rateFraction = loan.interestRate / 100;

  let totalAccrued = 0;
  if (loan.interestType === 'compound') {
    // Compound interest: S = P * ((1 + r)^n - 1)
    totalAccrued = currentPrincipal * (Math.pow(1 + rateFraction, months) - 1);
  } else {
    // Simple interest: I = P * r * n
    totalAccrued = currentPrincipal * rateFraction * months;
  }

  return Math.max(0, Math.round(totalAccrued));
}

/**
 * Calculates outstanding interest due after subtracting payments of type 'interest'
 */
export function getOutstandingInterest(loan: Loan, toDateStr: string): number {
  const accrued = getAccruedInterest(loan, toDateStr);
  const paidInterest = loan.payments
    .filter(p => p.type === 'interest')
    .reduce((sum, p) => sum + p.amount, 0);
  return Math.max(0, accrued - paidInterest);
}

/**
 * Finds the upcoming interest payment due day. For monthly interest payment, 
 * the due day is usually the same day of the month as the loan startDate.
 * Returns the Date object and the remaining days.
 */
export function getNextMonthlyDueInfo(loan: Loan, todayStr: string): { dueDateStr: string; daysLeft: number; label: string } {
  const start = new Date(loan.startDate);
  const today = new Date(todayStr);
  
  // Target day is the start date's day of month
  const targetDay = start.getDate();
  
  // Attempt current month, same day
  let targetDate = new Date(today.getFullYear(), today.getMonth(), targetDay);
  
  // If already passed in this month, move to next month
  if (targetDate < today) {
    targetDate = new Date(today.getFullYear(), today.getMonth() + 1, targetDay);
  }
  
  // Handle case where next month has fewer days (e.g., loan started on 31st, next month is Feb)
  if (targetDate.getDate() !== targetDay) {
    // Set to last day of that month
    targetDate = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  }

  // Calculate days left
  const diffTime = targetDate.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const formattedDueDate = targetDate.toISOString().split('T')[0];
  
  let label = `Chu kỳ ngày ${targetDay} hàng tháng`;
  if (loan.dueDate) {
    const finalDue = new Date(loan.dueDate);
    if (finalDue < targetDate) {
      const diffFinal = finalDue.getTime() - today.getTime();
      const daysFinalLeft = Math.ceil(diffFinal / (1000 * 60 * 60 * 24));
      return {
        dueDateStr: loan.dueDate,
        daysLeft: daysFinalLeft,
        label: 'Hạn cuối hợp đồng'
      };
    }
  }

  return {
    dueDateStr: formattedDueDate,
    daysLeft,
    label
  };
}

/**
 * Calculates all summary stats for dashboard
 */
export function calculateSummaryStats(loans: Loan[], todayStr: string): {
  totalActivePrincipal: number;
  totalActiveInterestExpected: number;
  totalPaidPrincipal: number;
  totalPaidInterest: number;
  overdueCount: number;
  dueSoonCount: number;
} {
  let totalActivePrincipal = 0;
  let totalActiveInterestExpected = 0;
  let totalPaidPrincipal = 0;
  let totalPaidInterest = 0;
  let overdueCount = 0;
  let dueSoonCount = 0;

  loans.forEach(loan => {
    // Total payments calculated across all loans
    const pPrincipal = loan.payments.filter(p => p.type === 'principal').reduce((sum, p) => sum + p.amount, 0);
    const pInterest = loan.payments.filter(p => p.type === 'interest').reduce((sum, p) => sum + p.amount, 0);
    
    totalPaidPrincipal += pPrincipal;
    totalPaidInterest += pInterest;

    if (loan.status !== 'paid') {
      const currentPrincipal = getCurrentPrincipal(loan);
      totalActivePrincipal += currentPrincipal;
      
      const outstandingInterest = getOutstandingInterest(loan, todayStr);
      totalActiveInterestExpected += outstandingInterest;

      // Overdue check (if final contract due date is passed)
      if (loan.dueDate && new Date(loan.dueDate) < new Date(todayStr)) {
        overdueCount++;
      }

      // Soon due check (if next monthly due or contract due date is within 5 days)
      const nextDue = getNextMonthlyDueInfo(loan, todayStr);
      if (nextDue.daysLeft >= 0 && nextDue.daysLeft <= 5) {
        dueSoonCount++;
      }
    }
  });

  return {
    totalActivePrincipal,
    totalActiveInterestExpected,
    totalPaidPrincipal,
    totalPaidInterest,
    overdueCount,
    dueSoonCount
  };
}

/**
 * Pre-populated mock data for lenders to preview immediately.
 */
export const MOCK_LOANS: Loan[] = [
  {
    id: 'l-1',
    borrowerId: 'b-1',
    borrowerName: 'Nguyễn Văn Nam',
    amount: 100000000, // 100M VND
    interestRate: 1.5, // 1.5% per month
    startDate: '2026-03-10',
    dueDate: '2027-03-10',
    interestType: 'simple',
    notes: 'Kèm theo hợp đồng viết tay thế chấp xe máy Honda SH.',
    status: 'active',
    payments: [
      { id: 'p-1', date: '2026-04-10', amount: 1500000, type: 'interest', notes: 'Đóng lãi kỳ 1' },
      { id: 'p-2', date: '2026-05-10', amount: 1500000, type: 'interest', notes: 'Đóng lãi kỳ 2' },
      { id: 'p-3', date: '2026-06-10', amount: 1500000, type: 'interest', notes: 'Đóng lãi kỳ 3' },
    ]
  },
  {
    id: 'l-2',
    borrowerId: 'b-2',
    borrowerName: 'Trần Thị Hương',
    amount: 50000000, // 50M VND
    interestRate: 2.0, // 2% per month
    startDate: '2026-05-15',
    dueDate: '2026-11-15',
    interestType: 'simple',
    notes: 'Khách quen, trả lãi đều đặn',
    status: 'active',
    payments: [] // Accruing interest...
  },
  {
    id: 'l-3',
    borrowerId: 'b-3',
    borrowerName: 'Phạm Minh Hoàng',
    amount: 20000000, // 20M VND
    interestRate: 3.0, // 3% per month
    startDate: '2026-04-01',
    dueDate: '2026-06-01',
    interestType: 'simple',
    notes: 'Vay nóng kinh doanh ngắn hạn',
    status: 'overdue',
    payments: [
      { id: 'p-4', date: '2026-05-01', amount: 600000, type: 'interest', notes: 'Đóng lãi tháng đầu tiên' },
    ]
  },
  {
    id: 'l-4',
    borrowerId: 'b-4',
    borrowerName: 'Lê Hoàng Anh',
    amount: 30000000,
    interestRate: 1.8,
    startDate: '2026-01-05',
    dueDate: '2026-04-05',
    interestType: 'simple',
    notes: 'Đã hoàn trả đầy đủ cả gốc lẫn lãi đúng hạn.',
    status: 'paid',
    payments: [
      { id: 'p-5', date: '2026-02-05', amount: 540000, type: 'interest', notes: 'Lãi T2' },
      { id: 'p-6', date: '2026-03-05', amount: 540000, type: 'interest', notes: 'Lãi T3' },
      { id: 'p-7', date: '2026-04-05', amount: 540000, type: 'interest', notes: 'Lãi T4' },
      { id: 'p-8', date: '2026-04-05', amount: 30000000, type: 'principal', notes: 'Hoàn trả tiền gốc dứt điểm' },
    ]
  }
];

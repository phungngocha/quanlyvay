export type InterestType = 'simple' | 'compound' | 'fixed-term';

export interface PaymentLog {
  id: string;
  date: string; // ISO String (YYYY-MM-DD)
  amount: number;
  type: 'principal' | 'interest';
  notes?: string;
}

export interface Borrower {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  facebook?: string;
  notes?: string;
}

export interface Loan {
  id: string;
  borrowerId: string;
  borrowerName: string; // denormalized for speed
  amount: number; // original principal amount
  interestRate: number; // rate per month in % (e.g., 2.5 means 2.5% per month)
  startDate: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD (optional length of loan)
  interestType: InterestType; // custom rate types
  notes?: string;
  payments: PaymentLog[];
  status: 'active' | 'paid' | 'overdue';
}

export interface LoanSummaryStats {
  totalActivePrincipal: number; // Tổng tiền gốc đang cho vay
  totalActiveInterestExpected: number; // Tổng tiền lãi đã phát sinh chưa thu dứt điểm
  totalPaidPrincipal: number; // Tổng gốc đã thu hồi
  totalPaidInterest: number; // Tổng lãi đã thu về
  overdueCount: number; // Số khoản vay quá hạn
  dueSoonCount: number; // Số khoản sắp đến hạn đóng lãi hoặc gốc trong 5 ngày tới
}

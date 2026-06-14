import React, { useState } from 'react';
import { Calculator, Percent, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { formatVND } from '../utils';

export default function InterestSimulator() {
  const [amount, setAmount] = useState<number>(30000000); // Default 30M
  const [rate, setRate] = useState<number>(2.0); // 2% per month
  const [months, setMonths] = useState<number>(6); // 6 months
  const [type, setType] = useState<'simple' | 'compound'>('simple');

  // Calculations
  const simpleInterest = amount * (rate / 100) * months;
  const compoundInterest = amount * (Math.pow(1 + rate / 100, months) - 1);
  const totalInterest = type === 'simple' ? simpleInterest : compoundInterest;
  const grandTotal = amount + totalInterest;
  const averageMonthlyPayment = grandTotal / months;

  const quickAmounts = [10000000, 20000000, 50000000, 100000000];

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
          <Calculator className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-base">Bộ Công Cụ Tính Thử Lãi Suất</h3>
          <p className="text-xs text-slate-400">Giúp tính toán nhanh lãi suất cho khách hàng trước khi làm hợp đồng gốc</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Sim Inputs */}
        <div className="space-y-4">
          
          {/* Amount slider / input */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs text-slate-300 font-bold">Số Tiền Muốn Vay (VND)</label>
              <span className="text-sm font-semibold text-emerald-400 font-mono">{formatVND(amount)}</span>
            </div>
            <input
              type="range"
              min="2000000"
              max="200000000"
              step="1000000"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>2 Triệu</span>
              <span>200 Triệu</span>
            </div>
            <div className="flex gap-1.5 mt-2">
              {quickAmounts.map(v => (
                <button
                  key={v}
                  onClick={() => setAmount(v)}
                  className={`text-[10px] px-2 py-0.5 rounded transition ${
                    amount === v 
                      ? 'bg-emerald-500 text-white font-semibold' 
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-755'
                  }`}
                >
                  {v / 1000000} triệu
                </button>
              ))}
            </div>
          </div>

          {/* Rate & Period inputs */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs text-slate-300 font-bold">Lãi / Tháng (%)</label>
                <span className="text-xs font-semibold text-teal-400 font-mono">{rate}%</span>
              </div>
              <input
                type="number"
                min="0.1"
                max="20"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-white font-semibold text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs text-slate-300 font-bold">Thời Hạn (Tháng)</label>
                <span className="text-xs font-semibold text-teal-400 font-mono">{months}T</span>
              </div>
              <input
                type="number"
                min="1"
                max="60"
                step="1"
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-white font-semibold text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Interest Type selection */}
          <div>
            <label className="text-xs text-slate-300 font-bold block mb-1.5">Hình Thức Tính Lãi</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setType('simple')}
                className={`text-xs py-2 rounded-xl font-semibold transition flex items-center justify-center gap-1.5 border ${
                  type === 'simple'
                    ? 'bg-emerald-500 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                }`}
              >
                Lãi Đơn (Gốc x Rate)
              </button>
              <button
                onClick={() => setType('compound')}
                className={`text-xs py-2 rounded-xl font-semibold transition flex items-center justify-center gap-1.5 border ${
                  type === 'compound'
                    ? 'bg-emerald-500 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
                }`}
              >
                Lãi Kép (Cộng dồn)
              </button>
            </div>
          </div>

        </div>

        {/* Results Screen */}
        <div className="bg-slate-850 rounded-xl p-5 border border-slate-800/80 flex flex-col justify-between">
          <div className="space-y-4">
            
            <div className="pb-3 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs text-slate-400">Khoản gốc ban đầu</span>
              <span className="font-mono text-sm font-semibold">{formatVND(amount)}</span>
            </div>

            <div className="pb-3 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs text-slate-400">Hình thức tính lãi suất</span>
              <span className="text-xs bg-slate-705 px-2 py-0.5 rounded text-amber-300 font-medium">
                {type === 'simple' ? 'Tính theo lãi đơn cố định' : 'Tính cộng dồn lãi kép'}
              </span>
            </div>

            <div className="pb-3 border-b border-slate-800 flex justify-between items-center">
              <div>
                <span className="text-xs text-slate-400 block">Tổng tiền lãi phát sinh</span>
                <span className="text-[10px] text-slate-500">Cho cả kỳ hạn {months} tháng</span>
              </div>
              <span className="font-mono text-base font-bold text-emerald-400">+{formatVND(totalInterest)}</span>
            </div>

            <div className="pb-3 border-b border-slate-800 flex justify-between items-center">
              <div>
                <span className="text-xs text-slate-300 font-semibold block">Tổng gốc + lãi cuối kỳ</span>
                <span className="text-[10px] text-slate-500">Phải trả dứt điểm hợp đồng</span>
              </div>
              <span className="font-mono text-lg font-extrabold text-white">{formatVND(grandTotal)}</span>
            </div>

            <div className="flex justify-between items-center">
              <div>
                <span className="text-xs text-slate-300 block">Trung bình chi trả hàng tháng</span>
                <span className="text-[10px] text-slate-500">Cả gốc lẫn lãi bình quân</span>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-300">{formatVND(averageMonthlyPayment)}/tháng</span>
            </div>

          </div>

          <div className="mt-5 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-400 leading-normal">
              {type === 'simple' 
                ? 'Công thức Lãi Đơn: Số tiền lãi mỗi kỳ không đổi. Thích hợp cho thu lãi hàng tháng và giữ nợ gốc định kỳ.'
                : 'Công thức Lãi Kép: Tiền lãi của mỗi kỳ cộng dồn vào gốc để tính lãi cho kỳ tiếp theo. Thích hợp cho vay tích lũy dài hạn.'
              }
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}

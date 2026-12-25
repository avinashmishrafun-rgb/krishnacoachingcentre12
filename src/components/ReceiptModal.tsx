import React from 'react';
import { Printer, Download, X } from 'lucide-react';
import type { FeeRecord } from '../types';
import { INSTITUTE } from '../lib/constants';
import { exportFeeReceiptPdf } from '../lib/exports';

interface ReceiptModalProps {
  fee: FeeRecord | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ fee, onClose }) => {
  if (!fee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 overflow-hidden print-only-area">
        <div className="bg-blue-900 text-white px-6 py-5 flex items-start justify-between">
          <div>
            <h2 className="font-display text-xl font-bold">{INSTITUTE.name}</h2>
            <p className="text-xs text-blue-100 mt-1">{INSTITUTE.fullAddress}</p>
            <p className="text-xs text-blue-200 mt-0.5 tabular-nums">
              Ph: {INSTITUTE.phones.join(' / ')} · Director: {INSTITUTE.director} ({INSTITUTE.directorQualification})
            </p>
          </div>
          <button
            onClick={onClose}
            className="no-print w-8 h-8 rounded-lg flex items-center justify-center text-blue-100 hover:bg-blue-800 cursor-pointer"
            aria-label="Close receipt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs font-semibold text-blue-800">Official Fee Receipt</p>
              <p className="font-mono text-base font-semibold tabular-nums">{fee.receiptNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Status</p>
              <p
                className={`text-sm font-bold ${
                  fee.status === 'paid'
                    ? 'text-emerald-700'
                    : fee.status === 'partial'
                    ? 'text-amber-700'
                    : 'text-red-700'
                }`}
              >
                {fee.status === 'paid' ? 'Paid in Full' : fee.status === 'partial' ? 'Partially Paid' : 'Pending'}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Student Name</p>
              <p className="font-semibold">{fee.studentName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Student ID</p>
              <p className="font-mono font-medium tabular-nums">{fee.studentId}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Class</p>
              <p className="font-medium">{fee.className}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Fee Month</p>
              <p className="font-mono tabular-nums">{fee.month}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Payment Mode</p>
              <p className="font-medium">{fee.paymentMode.replace('_', ' ').toUpperCase()}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Payment Date</p>
              <p className="font-mono tabular-nums">{fee.paymentDate || 'Unpaid'}</p>
            </div>
          </div>

          <table className="w-full text-sm border border-slate-200 rounded-lg overflow-hidden">
            <thead className="bg-blue-50 text-blue-950">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Fee Description</th>
                <th className="text-right px-4 py-2.5 font-semibold">Total</th>
                <th className="text-right px-4 py-2.5 font-semibold">Paid</th>
                <th className="text-right px-4 py-2.5 font-semibold">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-4 py-3">
                  Monthly Tuition Fee ({fee.month})
                  {fee.isSample && (
                    <span className="ml-2 text-xs text-amber-700 font-medium">(Sample)</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">
                  ₹{fee.totalAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-700 font-semibold">
                  ₹{fee.paidAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-red-700 font-semibold">
                  ₹{fee.balanceAmount.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>

          {fee.remarks && (
            <p className="text-xs text-slate-600">
              <span className="font-semibold">Remarks:</span> {fee.remarks}
            </p>
          )}

          <div className="flex items-end justify-between pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              System-generated receipt · Krishna Coaching Center, Kadipur
            </p>
            <div className="text-center">
              <div className="w-36 border-b border-slate-400 mb-1" />
              <p className="text-xs font-medium text-slate-700">Authorized Signature</p>
            </div>
          </div>
        </div>

        <div className="no-print bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-end gap-3">
          <button
            onClick={() => exportFeeReceiptPdf(fee)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-800 text-blue-900 text-sm font-semibold hover:bg-blue-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-800 text-white text-sm font-semibold hover:bg-blue-900 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
};

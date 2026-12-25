import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { FeeRecord, StudentRecord } from '../types';
import { INSTITUTE } from './constants';

export function exportStudentsToExcel(students: StudentRecord[]) {
  const rows = students.map((s, index) => ({
    'S.No.': index + 1,
    'Student ID': s.studentId,
    Name: s.name,
    "Father's Name": s.fatherName,
    "Mother's Name": s.motherName || '-',
    Class: s.className,
    Board: s.board,
    Subjects: s.subjects.join(', '),
    Mobile: s.mobile,
    Email: s.email || '-',
    'Admission Date': s.admissionDate,
    'Monthly Fee (INR)': s.monthlyFee,
    Status: s.status,
    'Sample Data': s.isSample ? 'Yes' : 'No',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Students');
  XLSX.writeFile(wb, `KCC_Students_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportStudentsToPdf(students: StudentRecord[]) {
  const doc = new jsPDF({ orientation: 'landscape' });
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text(INSTITUTE.name, 14, 15);
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(`${INSTITUTE.fullAddress} | Ph: ${INSTITUTE.phones.join(', ')}`, 14, 21);
  doc.text(`Student Registry Report — Generated ${new Date().toLocaleDateString('en-IN')}`, 14, 27);

  autoTable(doc, {
    startY: 32,
    head: [['Student ID', 'Name', "Father's Name", 'Class', 'Board', 'Mobile', 'Fee (INR)', 'Status']],
    body: students.map((s) => [
      s.studentId,
      s.isSample ? `${s.name} (Sample)` : s.name,
      s.fatherName,
      s.className,
      s.board,
      s.mobile,
      `Rs. ${s.monthlyFee}`,
      s.status,
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [30, 64, 175], textColor: 255 },
  });

  doc.save(`KCC_Students_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportFeeReceiptPdf(fee: FeeRecord) {
  const doc = new jsPDF();
  doc.setDrawColor(30, 64, 175);
  doc.setLineWidth(0.8);
  doc.rect(12, 12, 186, 132);

  doc.setFillColor(30, 64, 175);
  doc.rect(12, 12, 186, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(INSTITUTE.name, 105, 23, { align: 'center' });
  doc.setFontSize(9);
  doc.text(INSTITUTE.fullAddress, 105, 30, { align: 'center' });
  doc.text(`Phone: ${INSTITUTE.phones.join(' / ')}  |  Director: ${INSTITUTE.director} (${INSTITUTE.directorQualification})`, 105, 35, { align: 'center' });

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.text('OFFICIAL FEE RECEIPT', 105, 48, { align: 'center' });

  doc.setFontSize(10);
  const left = 20;
  const right = 115;
  doc.text(`Receipt No: ${fee.receiptNumber}`, left, 58);
  doc.text(`Payment Date: ${fee.paymentDate || new Date().toISOString().slice(0, 10)}`, right, 58);
  doc.text(`Student Name: ${fee.studentName}`, left, 66);
  doc.text(`Student ID: ${fee.studentId}`, right, 66);
  doc.text(`Class: ${fee.className}`, left, 74);
  doc.text(`Fee Month: ${fee.month}`, right, 74);
  doc.text(`Payment Mode: ${fee.paymentMode.toUpperCase()}`, left, 82);
  doc.text(`Status: ${fee.status.toUpperCase()}`, right, 82);

  autoTable(doc, {
    startY: 90,
    margin: { left: 20, right: 20 },
    head: [['Description', 'Total Fee', 'Paid Amount', 'Pending Balance']],
    body: [
      [
        `Monthly Tuition Fee (${fee.month})${fee.isSample ? ' [Sample]' : ''}`,
        `Rs. ${fee.totalAmount.toLocaleString('en-IN')}`,
        `Rs. ${fee.paidAmount.toLocaleString('en-IN')}`,
        `Rs. ${fee.balanceAmount.toLocaleString('en-IN')}`,
      ],
    ],
    headStyles: { fillColor: [239, 246, 255], textColor: [30, 58, 138] },
    styles: { fontSize: 10 },
  });

  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(fee.remarks ? `Remarks: ${fee.remarks}` : 'Thank you for choosing Krishna Coaching Center.', 20, 122);
  doc.text('Authorized Signature', 155, 132);
  doc.line(145, 127, 185, 127);

  doc.save(`KCC_Receipt_${fee.receiptNumber}.pdf`);
}

export function exportFeesReportExcel(fees: FeeRecord[]) {
  const rows = fees.map((f, i) => ({
    'S.No.': i + 1,
    'Receipt No': f.receiptNumber,
    'Student ID': f.studentId,
    Student: f.studentName,
    Class: f.className,
    Month: f.month,
    'Total (INR)': f.totalAmount,
    'Paid (INR)': f.paidAmount,
    'Balance (INR)': f.balanceAmount,
    Status: f.status,
    Mode: f.paymentMode,
    'Payment Date': f.paymentDate || '-',
    'Sample Data': f.isSample ? 'Yes' : 'No',
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Fee Ledger');
  XLSX.writeFile(wb, `KCC_Fees_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

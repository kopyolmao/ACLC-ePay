import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { feeService } from '../services/api';
import api from '../services/api';
import { formatAmount } from '../utils/formatAmount';

export default function AdminFeesPage() {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [selectedFee, setSelectedFee] = useState(null);
  const [feePeriods, setFeePeriods] = useState([]);
  const [feePeriodsLoading, setFeePeriodsLoading] = useState(false);
  const [showFeeModal, setShowFeeModal] = useState(false);
  
  // Filters and Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFeeType, setFilterFeeType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [formData, setFormData] = useState({
    studentId: '',
    feeType: 'Tuition',
    semester: '',
    totalAmount: '',
    dueDate: '',
    periodAmounts: [
      { periodName: 'Prelim', amount: '' },
      { periodName: 'Midterm', amount: '' },
      { periodName: 'Prefinal', amount: '' },
      { periodName: 'Final', amount: '' }
    ]
  });
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      console.log('[LoadData] Fetching fees and students...');
      const [feesData, studentsData] = await Promise.all([
        feeService.getAllFees(),
        api.get('/students').then(res => res.data)
      ]);
      console.log('[LoadData] Fees received:', feesData.length, 'fees');
      console.log('[LoadData] Students received:', studentsData.length, 'students');
      setFees(feesData);
      setStudents(studentsData);
    } catch (error) {
      console.error('[LoadData] Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const total = parseFloat(formData.totalAmount);
    if (!Number.isFinite(total) || total <= 0) {
      setFormError('Total amount must be greater than zero.');
      return;
    }

    const periodAmounts = formData.periodAmounts.map(p => ({
      periodName: p.periodName,
      amount: parseFloat(p.amount) || 0
    }));

    if (formData.feeType === 'Tuition') {
      const totalCents = Math.round(total * 100);
      const periodCents = periodAmounts.reduce((sum, p) => sum + Math.round(p.amount * 100), 0);
      if (periodAmounts.every(p => p.amount <= 0) || periodCents !== totalCents) {
        setFormError(
          `Payment periods must add up to ₱${total.toFixed(2)}. Current total is ₱${(periodCents / 100).toFixed(2)}.`
        );
        return;
      }
    }

    try {
      setIsCreating(true);
      const payload = {
        studentId: parseInt(formData.studentId),
        feeType: formData.feeType,
        semester: formData.semester,
        totalAmount: total,
        dueDate: formData.dueDate
      };

      if (formData.feeType === 'Tuition') {
        payload.periodAmounts = periodAmounts.filter(p => p.amount > 0);
      }

      await feeService.createFee(payload);
      alert('Fee created successfully!');
      setShowModal(false);
      setFormData({
        studentId: '',
        feeType: 'Tuition',
        semester: '',
        totalAmount: '',
        dueDate: '',
        periodAmounts: [
          { periodName: 'Prelim', amount: '' },
          { periodName: 'Midterm', amount: '' },
          { periodName: 'Prefinal', amount: '' },
          { periodName: 'Final', amount: '' }
        ]
      });
      loadData();
    } catch (error) {
      setFormError(error.response?.data?.message || 'Failed to create fee: ' + error.message);
    } finally {
      setIsCreating(false);
    }
  };

  const downloadTemplate = () => {
    const headers = ['Student Number', 'Fee Type', 'Semester', 'Total Amount', 'Due Date', 'Prelim', 'Midterm', 'Prefinal', 'Final'];
    const sampleRows = [
      // BSIT 2nd Year Students
      ['202400042', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400043', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400044', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400045', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400046', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400047', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400048', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400049', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400050', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400051', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400052', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400053', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400054', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400055', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400056', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400057', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400058', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400059', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400060', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400061', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400062', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400063', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400064', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400065', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400066', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400067', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400068', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400069', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400070', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400071', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400072', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400073', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400074', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400075', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400076', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400077', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400078', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400079', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400080', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400081', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400082', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      // BS Accountancy Students
      ['202400083', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400084', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400085', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400086', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400087', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400088', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400089', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400090', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400091', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400092', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      // BS Business Administration Students
      ['202400093', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400094', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400095', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400096', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400097', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400098', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400099', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400100', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400101', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400102', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      // BS Computer Science Students
      ['202400103', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400104', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400105', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400106', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400107', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400108', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400109', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400110', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400111', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250'],
      ['202400112', 'Tuition', '1st Sem 2024-2025', '29000', '2025-12-31', '7250', '7250', '7250', '7250']
    ];
    
    const csvContent = [
      headers.join(','),
      ...sampleRows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fee_template.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploadFile(file);
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target.result;
      const rows = text.split('\n').filter(row => row.trim());
      const headers = rows[0].split(',');
      
      const preview = rows.slice(1).map((row, index) => {
        const values = row.split(',');
        return {
          id: index,
          studentNumber: values[0]?.trim(),
          feeType: values[1]?.trim(),
          semester: values[2]?.trim(),
          totalAmount: values[3]?.trim(),
          dueDate: values[4]?.trim(),
          prelim: values[5]?.trim(),
          midterm: values[6]?.trim(),
          prefinal: values[7]?.trim(),
          final: values[8]?.trim()
        };
      });
      
      // Check for duplicates
      const previewWithDuplicates = preview.map(row => {
        const student = students.find(s => s.studentNumber === row.studentNumber);
        if (!student) return { ...row, isDuplicate: false, duplicateReason: 'Student not found' };
        
        const existingFee = fees.find(f => 
          f.studentNumber === row.studentNumber && 
          f.feeType === row.feeType && 
          f.semester === row.semester
        );
        
        return {
          ...row,
          isDuplicate: !!existingFee,
          duplicateReason: existingFee ? 'Fee already exists' : null
        };
      });
      
      setUploadPreview(previewWithDuplicates);
      setShowUploadModal(true);
    };
    
    reader.readAsText(file);
  };

  const confirmBulkUpload = async () => {
    try {
      setIsUploading(true);
      
      const payload = uploadPreview.map(row => {
        let formattedDate = row.dueDate;
        if (row.dueDate.includes('/')) {
          const [month, day, year] = row.dueDate.split('/');
          formattedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
        }
        
        return {
          studentNumber: row.studentNumber,
          feeType: row.feeType,
          semester: row.semester,
          totalAmount: parseFloat(row.totalAmount),
          dueDate: formattedDate,
          prelimAmount: parseFloat(row.prelim || 0),
          midtermAmount: parseFloat(row.midterm || 0),
          prefinalAmount: parseFloat(row.prefinal || 0),
          finalAmount: parseFloat(row.final || 0)
        };
      });
      
      const response = await api.post('/fees/bulk-upload', payload);
      
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadPreview([]);
      
      await loadData();
      
      const { created, skipped } = response.data;
      if (skipped > 0) {
        alert(`Successfully created ${created} fees!\n${skipped} fees were skipped (duplicates or student not found).`);
      } else {
        alert(`Successfully created ${created} fees!`);
      }
    } catch (error) {
      console.error('[BulkUpload] Error:', error);
      alert('Failed to upload fees: ' + error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'paid': return 'bg-emerald-100 text-emerald-800';
      case 'partial': return 'bg-amber-100 text-amber-800';
      case 'unpaid': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Filter and search logic
  const filteredFees = fees.filter(fee => {
    const matchesSearch = 
      fee.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fee.studentNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFeeType = !filterFeeType || fee.feeType === filterFeeType;
    const matchesStatus = !filterStatus || fee.status === filterStatus;
    const matchesSemester = !filterSemester || fee.semester === filterSemester;
    
    return matchesSearch && matchesFeeType && matchesStatus && matchesSemester;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredFees.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedFees = filteredFees.slice(startIndex, endIndex);

  // Get unique values for filters
  const uniqueFeeTypes = [...new Set(fees.map(f => f.feeType))].sort();
  const uniqueStatuses = [...new Set(fees.map(f => f.status))].sort();
  const uniqueSemesters = [...new Set(fees.map(f => f.semester))].sort();

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterFeeType, filterStatus, filterSemester]);

  const clearFilters = () => {
    setSearchTerm('');
    setFilterFeeType('');
    setFilterStatus('');
    setFilterSemester('');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || filterFeeType || filterStatus || filterSemester;
  const periodTotal = formData.periodAmounts.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  const handleViewFee = async (fee) => {
    setSelectedFee(fee);
    setFeePeriods([]);
    setFeePeriodsLoading(true);
    setShowFeeModal(true);
    try {
      const studentFees = await feeService.getStudentFees(fee.studentId);
      const fullFee = studentFees.find((f) => f.id === fee.id);
      const order = { Prelim: 1, Midterm: 2, Prefinal: 3, Final: 4, 'Full Payment': 5 };
      setFeePeriods(
        [...(fullFee?.paymentPeriods || [])].sort(
          (a, b) => (order[a.periodName] ?? 99) - (order[b.periodName] ?? 99)
        )
      );
    } catch (error) {
      console.error('[ViewFee] Failed to load periods:', error);
    } finally {
      setFeePeriodsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <div className="text-sm font-semibold text-gray-500">Loading fees...</div>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto pl-16 pr-4 sm:pr-6 lg:px-8 py-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Fee Management</h1>
              <p className="text-sm text-gray-500">Create and manage student fees</p>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto">
              <button
                onClick={downloadTemplate}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-2 text-sm font-semibold"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download Template
              </button>
              <label className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors flex items-center gap-2 text-sm font-semibold">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                Import Fees
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
              </label>
              <button
                onClick={() => { setFormError(''); setShowModal(true); }}
                className="px-4 py-2 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] transition-colors flex items-center gap-2 text-sm font-semibold"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create Fee
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-[#14225A] hover:underline font-semibold"
              >
                Clear Filters
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Search Student</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Name or USN"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none"
              />
            </div>

            {/* Fee Type Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Fee Type</label>
              <select
                value={filterFeeType}
                onChange={(e) => setFilterFeeType(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none"
              >
                <option value="">All Types</option>
                {uniqueFeeTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Status</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none"
              >
                <option value="">All Statuses</option>
                {uniqueStatuses.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            {/* Semester Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Semester</label>
              <select
                value={filterSemester}
                onChange={(e) => setFilterSemester(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none"
              >
                <option value="">All Semesters</option>
                {uniqueSemesters.map(semester => (
                  <option key={semester} value={semester}>{semester}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {/* Fees Table */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          <div className="divide-y divide-gray-100 md:hidden">
            {filteredFees.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-gray-500">No fees created yet.</p>
            ) : (
              paginatedFees.map((fee) => (
                <div key={fee.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">{fee.studentName}</p>
                      <p className="text-xs text-gray-500">{fee.feeType} · {fee.semester}</p>
                    </div>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusColor(fee.status)}`}>
                      {fee.status}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <dt className="text-xs text-gray-500">Total</dt>
                      <dd className="font-semibold text-gray-900">₱{formatAmount(fee.totalAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Balance</dt>
                      <dd className="font-semibold text-orange-600">₱{formatAmount(fee.balance)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Paid</dt>
                      <dd className="font-semibold text-emerald-600">₱{formatAmount(fee.paidAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-gray-500">Due</dt>
                      <dd className="text-gray-900">{new Date(fee.dueDate).toLocaleDateString()}</dd>
                    </div>
                  </dl>
                  <button
                    onClick={() => handleViewFee(fee)}
                    className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#14225A] hover:underline"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    View details
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Fee Type</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Semester</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Total</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Paid</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Balance</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Due Date</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filteredFees.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-6 py-16 text-center">
                      <div className="bg-gray-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                        <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="text-gray-700 text-xl font-bold">No fees created yet</div>
                      <p className="text-gray-500 mt-2">Click "Create Fee" to add a new fee</p>
                    </td>
                  </tr>
                ) : (
                  paginatedFees.map((fee) => (
                    <tr key={fee.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-bold text-gray-900">{fee.studentName}</p>
                          <p className="text-xs text-[#14225A] font-semibold">USN: {fee.studentNumber}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{fee.feeType}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{fee.semester}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-gray-900">
                        ₱{formatAmount(fee.totalAmount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-green-600">
                        ₱{formatAmount(fee.paidAmount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold text-orange-600">
                        ₱{formatAmount(fee.balance)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(fee.status)}`}>
                          {fee.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(fee.dueDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <button
                          onClick={() => handleViewFee(fee)}
                          title="View Fee Details"
                          className="p-2 text-[#14225A] hover:bg-gray-100 rounded-lg transition-colors duration-200"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {!loading && filteredFees.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-4 mt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-gray-600">
                Showing <span className="font-semibold text-gray-900">{startIndex + 1}</span> to <span className="font-semibold text-gray-900">{Math.min(endIndex, filteredFees.length)}</span> of <span className="font-semibold text-gray-900">{filteredFees.length}</span> fees
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {/* Page numbers */}
                <div className="flex gap-1">
                  {[...Array(totalPages)].map((_, idx) => {
                    const pageNum = idx + 1;
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                            currentPage === pageNum
                              ? 'bg-[#14225A] text-white'
                              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    } else if (
                      pageNum === currentPage - 2 ||
                      pageNum === currentPage + 2
                    ) {
                      return <span key={pageNum} className="px-2 py-2 text-gray-500">...</span>;
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slideUp">
            <div className="bg-[#14225A] text-white px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold">Create New Fee</h2>
              <button onClick={() => setShowModal(false)} className="text-2xl hover:text-gray-200">×</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Student</label>
                <select
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A]"
                  required
                >
                  <option value="">Select Student</option>
                  {students.filter(s => s.role.toLowerCase() === 'student').map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.fullName} ({student.studentNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fee Type</label>
                <select
                  value={formData.feeType}
                  onChange={(e) => setFormData({ ...formData, feeType: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A]"
                  required
                >
                  <option value="Tuition">Tuition</option>
                  <option value="Laboratory">Laboratory</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                  <option value="Library">Library</option>
                  <option value="ID">ID</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Semester</label>
                <input
                  type="text"
                  value={formData.semester}
                  onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                  placeholder="e.g., 1st Sem 2024-2025"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A]"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Total Amount (₱)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.totalAmount}
                  onChange={(e) => {
                    const total = e.target.value;
                    setFormData({ ...formData, totalAmount: total });
                    
                    // Auto-divide for Tuition
                    if (formData.feeType === 'Tuition' && total) {
                      const perPeriod = (parseFloat(total) / 4).toFixed(2);
                      setFormData(prev => ({
                        ...prev,
                        totalAmount: total,
                        periodAmounts: [
                          { periodName: 'Prelim', amount: perPeriod },
                          { periodName: 'Midterm', amount: perPeriod },
                          { periodName: 'Prefinal', amount: perPeriod },
                          { periodName: 'Final', amount: perPeriod }
                        ]
                      }));
                    }
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A]"
                  required
                />
                {formData.feeType !== 'Tuition' && (
                  <p className="text-xs text-gray-500 mt-1">Non-tuition fees are collected as a single Full Payment.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A]"
                  required
                />
              </div>

              {formData.feeType === 'Tuition' && (
                <div className="border-t pt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-3">Payment Periods (Auto-divided by 4)</label>
                  <div className="space-y-3">
                    {formData.periodAmounts.map((period, index) => (
                      <div key={period.periodName} className="flex items-center gap-3">
                        <span className="w-24 text-sm font-medium text-gray-700">{period.periodName}:</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={period.amount}
                          onChange={(e) => {
                            const newPeriods = [...formData.periodAmounts];
                            newPeriods[index].amount = e.target.value;
                            setFormData({ ...formData, periodAmounts: newPeriods });
                          }}
                          placeholder="₱0.00"
                          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A]"
                        />
                      </div>
                    ))}
                    <p className="text-xs text-gray-500 mt-2">Amounts are auto-calculated. You can manually adjust if needed.</p>
                    <p className={`text-xs font-semibold mt-1 ${
                      Math.round(periodTotal * 100) === Math.round((parseFloat(formData.totalAmount) || 0) * 100)
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      Periods total: ₱{periodTotal.toFixed(2)} of ₱{(parseFloat(formData.totalAmount) || 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {formError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="flex-1 px-6 py-3 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isCreating ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Creating...
                    </>
                  ) : (
                    'Create Fee'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={isCreating}
                  className="px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFeeModal && selectedFee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setShowFeeModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-[#14225A] text-white px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Fee Details</h2>
                <p className="text-sm text-white/70">{selectedFee.studentName} · {selectedFee.studentNumber}</p>
              </div>
              <button onClick={() => setShowFeeModal(false)} className="text-2xl hover:text-gray-200">×</button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">Fee Type</p>
                  <p className="text-lg font-bold text-gray-900">{selectedFee.feeType}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">Semester</p>
                  <p className="text-lg font-bold text-gray-900">{selectedFee.semester}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">Total Assessment</p>
                  <p className="text-lg font-bold text-gray-900">₱{formatAmount(selectedFee.totalAmount)}</p>
                </div>
                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">Total Paid</p>
                  <p className="text-lg font-bold text-green-600">₱{formatAmount(selectedFee.paidAmount)}</p>
                </div>
                <div className="rounded-xl bg-orange-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">Outstanding Balance</p>
                  <p className="text-lg font-bold text-orange-600">₱{formatAmount(selectedFee.balance)}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">Status</p>
                  <p className={`text-lg font-bold ${selectedFee.status === 'Paid' ? 'text-green-600' : selectedFee.status === 'Partial' ? 'text-yellow-600' : 'text-red-600'}`}>
                    {selectedFee.status}
                  </p>
                </div>
              </div>

              <h3 className="text-lg font-bold text-gray-900 mb-3">Payment Periods</h3>
              {feePeriodsLoading ? (
                <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4">Loading payment periods...</p>
              ) : feePeriods.length === 0 ? (
                <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4">
                  No payment periods recorded. This fee can be settled as one full payment.
                </p>
              ) : (
                <div className="overflow-x-auto border border-gray-200 rounded-xl">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Period</th>
                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-gray-500">Amount</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-gray-500">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Paid On</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {feePeriods.map((period) => (
                        <tr key={period.id}>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{period.periodName}</td>
                          <td className="px-4 py-3 text-sm text-right text-gray-900">₱{formatAmount(period.amount)}</td>
                          <td className="px-4 py-3 text-center">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              period.isPaid ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {period.isPaid ? 'Paid' : 'Unpaid'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {period.isPaid && period.paidAt ? new Date(period.paidAt).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-gray-50 px-6 py-4 rounded-b-2xl flex justify-end">
              <button
                onClick={() => setShowFeeModal(false)}
                className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-[#14225A] text-white px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold">Preview Bulk Upload</h2>
              <button onClick={() => setShowUploadModal(false)} className="text-2xl hover:text-gray-200">×</button>
            </div>
            
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">Review the data before importing {uploadPreview.length} fees:</p>
              
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border px-4 py-2 text-left">USN</th>
                      <th className="border px-4 py-2 text-left">Fee Type</th>
                      <th className="border px-4 py-2 text-left">Semester</th>
                      <th className="border px-4 py-2 text-right">Total</th>
                      <th className="border px-4 py-2 text-left">Due Date</th>
                      <th className="border px-4 py-2 text-right">Prelim</th>
                      <th className="border px-4 py-2 text-right">Midterm</th>
                      <th className="border px-4 py-2 text-right">Prefinal</th>
                      <th className="border px-4 py-2 text-right">Final</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploadPreview.map((row) => (
                      <tr key={row.id} className={`hover:bg-gray-50 ${row.isDuplicate ? 'bg-orange-50' : ''}`}>
                        <td className="border px-4 py-2">
                          {row.studentNumber}
                          {row.isDuplicate && <span className="ml-2 text-xs text-orange-600 font-semibold">(Duplicate - will skip)</span>}
                          {row.duplicateReason === 'Student not found' && <span className="ml-2 text-xs text-red-600 font-semibold">(Student not found)</span>}
                        </td>
                        <td className="border px-4 py-2">{row.feeType}</td>
                        <td className="border px-4 py-2">{row.semester}</td>
                        <td className="border px-4 py-2 text-right">₱{formatAmount(row.totalAmount)}</td>
                        <td className="border px-4 py-2">{row.dueDate}</td>
                        <td className="border px-4 py-2 text-right">{row.prelim ? `₱${formatAmount(row.prelim)}` : '-'}</td>
                        <td className="border px-4 py-2 text-right">{row.midterm ? `₱${formatAmount(row.midterm)}` : '-'}</td>
                        <td className="border px-4 py-2 text-right">{row.prefinal ? `₱${formatAmount(row.prefinal)}` : '-'}</td>
                        <td className="border px-4 py-2 text-right">{row.final ? `₱${formatAmount(row.final)}` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-3 pt-6">
                <button
                  onClick={confirmBulkUpload}
                  disabled={isUploading}
                  className="flex-1 px-6 py-3 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Uploading...
                    </>
                  ) : (
                    `Confirm & Import ${uploadPreview.length} Fees`
                  )}
                </button>
                <button
                  onClick={() => setShowUploadModal(false)}
                  disabled={isUploading}
                  className="px-6 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

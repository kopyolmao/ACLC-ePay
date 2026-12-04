import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authService } from '../services/api';
import axios from 'axios';
import ConfirmDialog from '../components/ConfirmDialog';
import { validateEmail, validateStudentNumber, validateName } from '../utils/validation';
import { formatAmount } from '../utils/formatAmount';

// ACLC Mandaue college programs. Keep in sync with the backend allow-list.
const COURSE_OPTIONS = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Business Administration',
  'BS Hospitality Management',
  'BS Accountancy'
];
const COURSE_ALIASES = {
  BSIT: 'BS Information Technology',
  BSCS: 'BS Computer Science',
  BSBA: 'BS Business Administration',
  BSHM: 'BS Hospitality Management',
  BSA: 'BS Accountancy'
};
const YEAR_LEVEL_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const normalizeCourse = (value) => {
  if (!value) return '';
  const trimmed = value.trim();
  return COURSE_OPTIONS.includes(trimmed)
    ? trimmed
    : COURSE_ALIASES[trimmed.toUpperCase()] || '';
};

function AdminStudentsPage() {
  const navigate = useNavigate();
  const user = authService.getCurrentUser();
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [yearLevelFilter, setYearLevelFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [balanceFilter, setBalanceFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isUploading, setIsUploading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    studentNumber: '',
    fullName: '',
    email: '',
    address: '',
    course: '',
    yearLevel: ''
  });
  const [isAdding, setIsAdding] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, type: '', studentId: null });
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (user.role?.toLowerCase() !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchStudents();
  }, [searchTerm, courseFilter, yearLevelFilter, roleFilter, sortBy, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, courseFilter, yearLevelFilter, roleFilter, paymentStatusFilter, balanceFilter]);

  useEffect(() => {
    let filtered = [...students];

    if (paymentStatusFilter) {
      filtered = filtered.filter((student) => {
        const totalFees = student.totalFees || 0;
        const totalPaid = student.totalPaid || 0;

        if (paymentStatusFilter === 'Paid') return totalFees > 0 && totalPaid >= totalFees;
        if (paymentStatusFilter === 'Partial') return totalFees > 0 && totalPaid > 0 && totalPaid < totalFees;
        if (paymentStatusFilter === 'Unpaid') return totalFees > 0 && totalPaid <= 0;
        return true;
      });
    }

    if (balanceFilter) {
      filtered = filtered.filter((student) => {
        const totalFees = student.totalFees || 0;
        const balance = Math.max(0, totalFees - (student.totalPaid || 0));
        if (totalFees <= 0) return false;

        if (balanceFilter === 'over50000') return balance > 50000;
        if (balanceFilter === '10000to50000') return balance >= 10000 && balance <= 50000;
        if (balanceFilter === 'under10000') return balance < 10000;
        return true;
      });
    }

    setFilteredStudents(filtered);
  }, [students, paymentStatusFilter, balanceFilter]);

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (courseFilter) params.append('course', courseFilter);
      if (yearLevelFilter) params.append('yearLevel', yearLevelFilter);
      if (roleFilter) params.append('role', roleFilter);
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);

      const response = await axios.get(`http://localhost:5000/api/students?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(response.data.filter((student) => student.role?.toLowerCase() === 'student'));
      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch students', err);
      setLoading(false);
    }
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setEditForm({
      fullName: student.fullName,
      email: student.email,
      address: student.address || '',
      course: normalizeCourse(student.course),
      yearLevel: YEAR_LEVEL_OPTIONS.includes(student.yearLevel) ? student.yearLevel : ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    
    // Validate inputs
    const errors = {};
    if (!validateName(editForm.fullName)) {
      errors.fullName = 'Please enter a valid name (2-100 characters, letters only)';
    }
    if (!validateEmail(editForm.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast.error('Please fix the validation errors');
      return;
    }
    setValidationErrors({});
    
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:5000/api/students/${selectedStudent.id}`, editForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Student updated successfully!');
      setShowEditModal(false);
      fetchStudents();
    } catch (error) {
      toast.error('Failed to update student: ' + error.message);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/students/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Student deleted successfully!');
      fetchStudents();
    } catch (error) {
      toast.error('Failed to delete student: ' + error.message);
    }
  };

  const handleResetPassword = async (studentId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/students/${studentId}/reset-password`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Password reset to "stud123" successfully!');
    } catch (error) {
      toast.error('Failed to reset password: ' + error.message);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (isAdding) return;
    
    // Validate inputs
    const errors = {};
    if (!validateStudentNumber(addForm.studentNumber)) {
      errors.studentNumber = 'Student number must be 6-20 alphanumeric characters';
    }
    if (!validateName(addForm.fullName)) {
      errors.fullName = 'Please enter a valid name (2-100 characters, letters only)';
    }
    if (!validateEmail(addForm.email)) {
      errors.email = 'Please enter a valid email address';
    }
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      toast.error('Please fix the validation errors');
      return;
    }
    setValidationErrors({});
    
    setIsAdding(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:5000/api/students/bulk-upload', [addForm], {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.createdCount === 0) {
        const reason = response.data.errors?.join(', ') || 'The student was not created';
        throw new Error(reason);
      }

      toast.success('Student added successfully! Welcome email sent with credentials.');
      setShowAddModal(false);
      setAddForm({
        studentNumber: '',
        fullName: '',
        email: '',
        address: '',
        course: '',
        yearLevel: ''
      });
      fetchStudents();
    } catch (error) {
      toast.error('Failed to add student: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsAdding(false);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setCourseFilter('');
    setYearLevelFilter('');
    setRoleFilter('');
    setPaymentStatusFilter('');
    setBalanceFilter('');
    setSortBy('createdAt');
    setSortOrder('desc');
  };

  const uniqueCourses = [...new Set(students.map(s => s.course).filter(Boolean))];
  const uniqueYearLevels = [...new Set(students.map(s => s.yearLevel).filter(Boolean))];

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentStudents = filteredStudents.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);
  const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-PH');
  };

  const openStudentModal = (student) => {
    setSelectedStudent(student);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedStudent(null);
  };

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  const downloadTemplate = () => {
    const headers = ['Student Number', 'Full Name', 'Email', 'Course', 'Year Level', 'Address'];
    const sampleRows = [
      // BSIT 2nd Year Students
      ['202400042', 'SHARLA ROA', 'sharla.roa@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400043', 'Mianie Dichos', 'mianie.dichos@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400044', 'Jomar Quia-ot', 'jomar.quiaot@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400045', 'JESIELO SANICO', 'jesielo.sanico@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400046', 'R. Semense', 'r.semense@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400047', 'Charles Raganas', 'charles.raganas@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400048', 'walter canazares', 'walter.canazares@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400049', 'Rica Joy Gonato', 'ricajoy.gonato@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400050', 'JOHNDALE D Cuizon', 'johndale.cuizon@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400051', 'Clifford Molina', 'clifford.molina@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400052', 'Stephanie Dian Rosales', 'stephaniedian.rosales@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400053', 'Benjie B. Acuin', 'benjie.acuin@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400054', 'Kyla Francisco', 'kyla.francisco@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400055', 'Joshua O. Noquaio', 'joshua.noquaio@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400056', 'Rona O. Roca', 'rona.roca@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400057', 'JHESON VILLARIN', 'jheson.villarin@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400058', 'Hessel Cosep', 'hessel.cosep@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400059', 'James Denver Minoza', 'jamesdenver.minoza@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400060', 'John Dave Mondia', 'johndave.mondia@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400061', 'Kirk Liam M Cardiente', 'kirkliam.cardiente@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400062', 'STELAH MARISH Momo', 'stelahmarish.momo@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400063', 'Nino Mar Magsipoc', 'ninomar.magsipoc@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400064', 'Margie M Mamites', 'margie.mamites@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400065', 'John Riemar Dimpaa', 'johnriemar.dimpaa@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400066', 'AirlDaniel Y. Quiño', 'airldaniel.quino@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400067', 'Kristoff J Rulete', 'kristoff.rulete@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400068', 'Mark Reinier Calambro', 'markreinier.calambro@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400069', 'John David S. Sayno', 'johndavid.sayno@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400070', 'Ronaly Monsuller', 'ronaly.monsuller@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400071', 'JOHN BILLY SOLLANO', 'johnbilly.sollano@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400072', 'Ariel O. Emit', 'ariel.emit@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400073', 'Rhayl Dolloso', 'rhayl.dolloso@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400074', 'JENNY ANNE ANG', 'jennyanne.ang@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400075', 'Andre Scott Valiente', 'andrescott.valiente@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400076', 'Enjely Lariosa', 'enjely.lariosa@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400077', 'Jameskenneth M. Nagpacan', 'jameskenneth.nagpacan@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400078', 'LAWRENCE MALIGRO', 'lawrence.maligro@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400079', 'Laurence Moreno', 'laurence.moreno@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400080', 'Nhel Andrian Pendijito', 'nhelandrian.pendijito@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400081', 'Cyril Getutua E.', 'cyrilgetutua.e@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      ['202400082', 'Rubieanne Abpit', 'rubieanne.abpit@student.aclc.edu.ph', 'BS Information Technology', '2nd Year', 'ACLC College'],
      // BS Accountancy Students
      ['202400083', 'Catherine Bautista', 'catherine.bautista@student.aclc.edu.ph', 'BS Accountancy', '1st Year', 'ACLC College'],
      ['202400084', 'Mark Anthony Cruz', 'markanthony.cruz@student.aclc.edu.ph', 'BS Accountancy', '2nd Year', 'ACLC College'],
      ['202400085', 'Patricia Dizon', 'patricia.dizon@student.aclc.edu.ph', 'BS Accountancy', '3rd Year', 'ACLC College'],
      ['202400086', 'Christian Enriquez', 'christian.enriquez@student.aclc.edu.ph', 'BS Accountancy', '1st Year', 'ACLC College'],
      ['202400087', 'Michelle Flores', 'michelle.flores@student.aclc.edu.ph', 'BS Accountancy', '2nd Year', 'ACLC College'],
      ['202400088', 'Ryan Gutierrez', 'ryan.gutierrez@student.aclc.edu.ph', 'BS Accountancy', '4th Year', 'ACLC College'],
      ['202400089', 'Angela Herrera', 'angela.herrera@student.aclc.edu.ph', 'BS Accountancy', '1st Year', 'ACLC College'],
      ['202400090', 'Kevin Ignacio', 'kevin.ignacio@student.aclc.edu.ph', 'BS Accountancy', '3rd Year', 'ACLC College'],
      ['202400091', 'Nicole Jacinto', 'nicole.jacinto@student.aclc.edu.ph', 'BS Accountancy', '2nd Year', 'ACLC College'],
      ['202400092', 'Luis Kalaw', 'luis.kalaw@student.aclc.edu.ph', 'BS Accountancy', '1st Year', 'ACLC College'],
      // BS Business Administration Students
      ['202400093', 'Andrea Luna', 'andrea.luna@student.aclc.edu.ph', 'BS Business Administration', '1st Year', 'ACLC College'],
      ['202400094', 'Daniel Mendoza', 'daniel.mendoza@student.aclc.edu.ph', 'BS Business Administration', '2nd Year', 'ACLC College'],
      ['202400095', 'Grace Navarro', 'grace.navarro@student.aclc.edu.ph', 'BS Business Administration', '3rd Year', 'ACLC College'],
      ['202400096', 'Paul Ocampo', 'paul.ocampo@student.aclc.edu.ph', 'BS Business Administration', '1st Year', 'ACLC College'],
      ['202400097', 'Rachel Perez', 'rachel.perez@student.aclc.edu.ph', 'BS Business Administration', '4th Year', 'ACLC College'],
      ['202400098', 'Steven Quizon', 'steven.quizon@student.aclc.edu.ph', 'BS Business Administration', '2nd Year', 'ACLC College'],
      ['202400099', 'Tiffany Rivera', 'tiffany.rivera@student.aclc.edu.ph', 'BS Business Administration', '1st Year', 'ACLC College'],
      ['202400100', 'Vincent Salazar', 'vincent.salazar@student.aclc.edu.ph', 'BS Business Administration', '3rd Year', 'ACLC College'],
      ['202400101', 'Wendy Tan', 'wendy.tan@student.aclc.edu.ph', 'BS Business Administration', '2nd Year', 'ACLC College'],
      ['202400102', 'Xavier Uy', 'xavier.uy@student.aclc.edu.ph', 'BS Business Administration', '1st Year', 'ACLC College'],
      // BS Computer Science Students
      ['202400103', 'Yvonne Villanueva', 'yvonne.villanueva@student.aclc.edu.ph', 'BS Computer Science', '1st Year', 'ACLC College'],
      ['202400104', 'Zachary Wong', 'zachary.wong@student.aclc.edu.ph', 'BS Computer Science', '2nd Year', 'ACLC College'],
      ['202400105', 'Amanda Yap', 'amanda.yap@student.aclc.edu.ph', 'BS Computer Science', '3rd Year', 'ACLC College'],
      ['202400106', 'Brandon Zamora', 'brandon.zamora@student.aclc.edu.ph', 'BS Computer Science', '1st Year', 'ACLC College'],
      ['202400107', 'Crystal Alvarez', 'crystal.alvarez@student.aclc.edu.ph', 'BS Computer Science', '4th Year', 'ACLC College'],
      ['202400108', 'Dennis Bautista', 'dennis.bautista@student.aclc.edu.ph', 'BS Computer Science', '2nd Year', 'ACLC College'],
      ['202400109', 'Erica Castro', 'erica.castro@student.aclc.edu.ph', 'BS Computer Science', '1st Year', 'ACLC College'],
      ['202400110', 'Francis Dela Rosa', 'francis.delarosa@student.aclc.edu.ph', 'BS Computer Science', '3rd Year', 'ACLC College'],
      ['202400111', 'Gina Estrada', 'gina.estrada@student.aclc.edu.ph', 'BS Computer Science', '2nd Year', 'ACLC College'],
      ['202400112', 'Henry Fuentes', 'henry.fuentes@student.aclc.edu.ph', 'BS Computer Science', '1st Year', 'ACLC College']
    ];
    
    const csvContent = [
      headers.join(','),
      ...sampleRows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_template.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleFileUpload = (e) => {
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
          fullName: values[1]?.trim(),
          email: values[2]?.trim(),
          course: values[3]?.trim() || '',
          yearLevel: values[4]?.trim() || '',
          address: values[5]?.trim() || ''
        };
      });
      
      // Check for duplicates in existing students
      const token = localStorage.getItem('token');
      try {
        const response = await axios.get('http://localhost:5000/api/students', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const existingStudents = response.data;
        
        // Mark duplicates
        const previewWithDuplicates = preview.map(student => {
          const isDuplicate = existingStudents.some(existing => 
            existing.email === student.email || existing.studentNumber === student.studentNumber
          );
          return { ...student, isDuplicate };
        });
        
        setUploadPreview(previewWithDuplicates);
      } catch (error) {
        console.error('Failed to check duplicates:', error);
        setUploadPreview(preview);
      }
      
      setShowUploadModal(true);
    };
    
    reader.readAsText(file);
  };

  const confirmBulkUpload = async () => {
    if (isUploading) return;
    
    setIsUploading(true);
    try {
      const token = localStorage.getItem('token');
      
      const response = await axios.post('http://localhost:5000/api/students/bulk-upload', uploadPreview, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success(`Bulk upload completed! Created: ${response.data.createdCount}, Skipped: ${response.data.skippedCount}, Emails Sent: ${response.data.emailsSent}`);
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadPreview([]);
      fetchStudents();
    } catch (error) {
      toast.error('Failed to upload students: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-full">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto pl-16 pr-4 sm:pr-6 lg:px-8 py-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Student Management</h1>
              <p className="text-sm text-gray-500">View and manage all students</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] transition-colors flex items-center gap-2 text-sm font-semibold"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Student
              </button>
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
                Import Students
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search and Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-px bg-gray-100 rounded-2xl border border-gray-200 overflow-hidden mb-6">
          {/* Search */}
          <div className="lg:col-span-2 bg-white p-6">
            <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Search Students</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name, student number, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Total Students */}
          <div className="bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Students</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{students.length}</p>
          </div>

          {/* Filtered Results */}
          <div className="bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Showing</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{filteredStudents.length}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
            <button
              onClick={clearFilters}
              className="text-sm text-gray-700 hover:text-gray-900 font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Reset
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Course Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Course</label>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none text-gray-700"
              >
                <option value="">All Courses</option>
                {uniqueCourses.map((course) => (
                  <option key={course} value={course}>{course}</option>
                ))}
              </select>
            </div>
            {/* Year Level Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Year Level</label>
              <select
                value={yearLevelFilter}
                onChange={(e) => setYearLevelFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none text-gray-700"
              >
                <option value="">All Year Levels</option>
                {uniqueYearLevels.map((yearLevel) => (
                  <option key={yearLevel} value={yearLevel}>{yearLevel}</option>
                ))}
              </select>
            </div>
            {/* Payment Status Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Payment Status</label>
              <select
                value={paymentStatusFilter}
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none text-gray-700"
              >
                <option value="">All Statuses</option>
                <option value="Paid">Paid</option>
                <option value="Partial">Partial Balance</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
            {/* Tuition Balance Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">Tuition Balance</label>
              <select
                value={balanceFilter}
                onChange={(e) => setBalanceFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] outline-none text-gray-700"
              >
                <option value="">All Balances</option>
                <option value="over50000">Over ₱50,000</option>
                <option value="10000to50000">₱10,000 - ₱50,000</option>
                <option value="under10000">Under ₱10,000</option>
              </select>
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-16 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-[#14225A] mx-auto mb-4"></div>
              <div className="text-sm font-semibold text-gray-500">Loading students...</div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="p-16 text-center">
              <div className="bg-gray-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
              <div className="text-gray-700 text-xl font-bold">No students found</div>
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-100 md:hidden">
                {currentStudents.map((student) => (
                  <div key={student.id} className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#14225A] text-sm font-bold text-white">
                        {student.fullName?.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900">{student.fullName}</p>
                        <p className="text-xs text-gray-500">USN: {student.studentNumber}</p>
                      </div>
                      <p className="text-sm font-bold text-emerald-600">₱{formatAmount(student.totalPaid)}</p>
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      {student.course || 'Not set'} · {student.yearLevel || 'Not set'}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {student.tuitionRecords || 0} tuition record{student.tuitionRecords === 1 ? '' : 's'} · {student.paidPayments || 0} paid payment{student.paidPayments === 1 ? '' : 's'}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/admin/students/${student.id}/history`)}
                        className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                        title="View Complete History"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => openStudentModal(student)}
                        className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                        title="Quick View"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => openEditModal(student)}
                        className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                        title="Edit Student"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 sticky left-0 bg-gray-50 z-10">Student Info</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Course & Year</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">Tuition Records</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">Paid Payments</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500">Total Paid</th>
                    <th className="px-6 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-500 sticky right-0 bg-gray-50 z-10">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {currentStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-6 py-4 sticky left-0 bg-white z-10">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 h-12 w-12 bg-[#14225A] rounded-full flex items-center justify-center text-white font-bold text-lg">
                            {student.fullName?.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-gray-900 truncate">{student.fullName}</div>
                            <div className="text-xs text-[#14225A] font-semibold">USN: {student.studentNumber}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">{student.course || <span className="text-gray-400 italic">Not set</span>}</div>
                        <div className="text-xs text-gray-600">{student.yearLevel || <span className="text-gray-400 italic">Not set</span>}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-semibold">
                          {student.tuitionRecords || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-sm font-semibold">
                          {student.paidPayments || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-bold text-emerald-600">
                        ₱{formatAmount(student.totalPaid)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap sticky right-0 bg-white z-10">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => navigate(`/admin/students/${student.id}/history`)}
                            className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                            title="View Complete History"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => openStudentModal(student)}
                            className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                            title="Quick View"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => openEditModal(student)}
                            className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                            title="Edit Student"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </div>

        {/* Pagination */}
        {!loading && filteredStudents.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-4 mt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-gray-600">
                Showing <span className="font-semibold text-gray-900">{indexOfFirstItem + 1}</span> to <span className="font-semibold text-gray-900">{Math.min(indexOfLastItem, filteredStudents.length)}</span> of <span className="font-semibold text-gray-900">{filteredStudents.length}</span> students
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={prevPage}
                  disabled={currentPage === 1}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <div className="flex gap-1">
                  {[...Array(totalPages)].map((_, index) => {
                    const pageNumber = index + 1;
                    if (
                      pageNumber === 1 ||
                      pageNumber === totalPages ||
                      (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={pageNumber}
                          onClick={() => paginate(pageNumber)}
                          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                            currentPage === pageNumber
                              ? 'bg-[#14225A] text-white'
                              : 'border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {pageNumber}
                        </button>
                      );
                    } else if (
                      pageNumber === currentPage - 2 ||
                      pageNumber === currentPage + 2
                    ) {
                      return <span key={pageNumber} className="px-2 py-2">...</span>;
                    }
                    return null;
                  })}
                </div>
                <button
                  onClick={nextPage}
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

      {/* Student Details Modal */}
      {showModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-[#14225A] text-white p-8 rounded-t-2xl">
              <div className="relative z-10">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/10 text-white rounded-2xl w-20 h-20 flex items-center justify-center font-bold text-4xl">
                      {selectedStudent.fullName?.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold mb-1">{selectedStudent.fullName}</h2>
                      <p className="text-white/70 text-lg">{selectedStudent.studentNumber}</p>
                    </div>
                  </div>
                  <button onClick={closeModal} className="text-white hover:bg-white/10 rounded-full p-2 transition-colors">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            <div className="p-8">
              {/* Stats Cards */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Tuition Records</p>
                  <p className="text-3xl font-bold text-gray-900">{selectedStudent.tuitionRecords || 0}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Paid Payments</p>
                  <p className="text-3xl font-bold text-emerald-600">{selectedStudent.paidPayments || 0}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1">Total Paid</p>
                  <p className="text-2xl font-bold text-emerald-600">₱{formatAmount(selectedStudent.totalPaid)}</p>
                </div>
              </div>

              {/* Student Information */}
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-gray-900 mb-4">Student Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-sm text-gray-600 mb-1">USN</p>
                    <p className="text-lg font-semibold text-gray-900">{selectedStudent.studentNumber}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-sm text-gray-600 mb-1">Role</p>
                    <span className={`px-3 py-1 inline-flex text-sm font-semibold rounded-full ${
                      selectedStudent.role?.toLowerCase() === 'admin' 
                        ? 'bg-amber-100 text-amber-800' 
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {selectedStudent.role}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-sm text-gray-600 mb-1">Course</p>
                    <p className="text-lg font-semibold text-gray-900">{selectedStudent.course || <span className="text-gray-400 italic">Not set</span>}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-sm text-gray-600 mb-1">Year Level</p>
                    <p className="text-lg font-semibold text-gray-900">{selectedStudent.yearLevel || <span className="text-gray-400 italic">Not set</span>}</p>
                  </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">Address</p>
                  <p className="text-lg font-semibold text-gray-900">{selectedStudent.address || <span className="text-gray-400 italic">Not set</span>}</p>
                </div>

                <div className="bg-gray-50 p-4 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">Registered On</p>
                  <p className="text-sm text-gray-900">{formatDate(selectedStudent.createdAt)}</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 p-6 rounded-b-2xl flex justify-end space-x-3">
              <button
                onClick={() => navigate(`/admin/students/${selectedStudent.id}/history`)}
                className="px-5 py-2.5 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] transition-colors font-semibold"
              >
                View Full Details
              </button>
              <button onClick={closeModal} className="px-5 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEditModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="bg-[#14225A] text-white p-8 rounded-t-2xl">
              <div className="relative z-10">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/10 text-white rounded-2xl w-20 h-20 flex items-center justify-center font-bold text-4xl">
                      {selectedStudent.fullName?.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold mb-1">Edit Student</h2>
                      <p className="text-white/70 text-lg">{selectedStudent.studentNumber} • {selectedStudent.fullName}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowEditModal(false)} 
                    className="text-white hover:bg-white/10 rounded-full p-2 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleEditSubmit} className="p-8">
              <div className="space-y-6">
                {/* Personal Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name *</label>
                      <input
                        type="text"
                        value={editForm.fullName}
                        onChange={(e) => {
                          setEditForm({...editForm, fullName: e.target.value});
                          if (validationErrors.fullName) {
                            const newErrors = {...validationErrors};
                            delete newErrors.fullName;
                            setValidationErrors(newErrors);
                          }
                        }}
                        className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:bg-white outline-none transition-all duration-200 ${
                          validationErrors.fullName ? 'border-red-500' : 'border-gray-300 focus:border-[#14225A]'
                        }`}
                        required
                      />
                      {validationErrors.fullName && (
                        <p className="text-xs text-red-600 mt-1">{validationErrors.fullName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address *</label>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => {
                          setEditForm({...editForm, email: e.target.value});
                          if (validationErrors.email) {
                            const newErrors = {...validationErrors};
                            delete newErrors.email;
                            setValidationErrors(newErrors);
                          }
                        }}
                        className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:bg-white outline-none transition-all duration-200 ${
                          validationErrors.email ? 'border-red-500' : 'border-gray-300 focus:border-[#14225A]'
                        }`}
                        required
                      />
                      {validationErrors.email && (
                        <p className="text-xs text-red-600 mt-1">{validationErrors.email}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Academic Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    Academic Information
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Course</label>
                      <select
                        value={editForm.course}
                        onChange={(e) => setEditForm({...editForm, course: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] focus:bg-white outline-none transition-all duration-200"
                        required
                      >
                        <option value="">Select course</option>
                        {COURSE_OPTIONS.map((course) => (
                          <option key={course} value={course}>{course}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Year Level</label>
                      <select
                        value={editForm.yearLevel}
                        onChange={(e) => setEditForm({...editForm, yearLevel: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] focus:bg-white outline-none transition-all duration-200"
                        required
                      >
                        <option value="">Select year level</option>
                        {YEAR_LEVEL_OPTIONS.map((yearLevel) => (
                          <option key={yearLevel} value={yearLevel}>{yearLevel}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Contact Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Contact Information
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Complete Address</label>
                    <textarea
                      value={editForm.address}
                      onChange={(e) => setEditForm({...editForm, address: e.target.value})}
                      placeholder="Street, Barangay, City, Province"
                      className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] focus:bg-white outline-none transition-all duration-200 resize-none"
                      rows="3"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-8 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold transition-colors flex items-center gap-2"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Cancel
                </button>
              </div>
            </form>

            {/* Management Actions */}
            <div className="bg-gray-50 p-8 rounded-b-2xl border-t border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-red-100 rounded-full p-2">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Danger Zone</h3>
                  <p className="text-sm text-gray-600">Irreversible actions - proceed with caution</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {selectedStudent.role?.toLowerCase() === 'admin' ? (
                  <p className="col-span-2 text-sm text-gray-600">
                    Admin accounts cannot be deleted or reset from this screen.
                  </p>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDialog({ isOpen: true, type: 'reset', studentId: selectedStudent.id })}
                      className="px-6 py-3 bg-white border border-orange-300 text-orange-700 rounded-xl hover:bg-orange-50 font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                      Reset Password
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowEditModal(false);
                        setConfirmDialog({ isOpen: true, type: 'delete', studentId: selectedStudent.id });
                      }}
                      className="px-6 py-3 bg-white border border-red-300 text-red-700 rounded-xl hover:bg-red-50 font-semibold transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete Student
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-[#14225A] text-white px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold">Preview Bulk Student Registration</h2>
              <button onClick={() => setShowUploadModal(false)} className="text-2xl hover:text-gray-200">×</button>
            </div>
            
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">
                Review the data before registering {uploadPreview.length} students:
                {uploadPreview.some(s => s.isDuplicate) && (
                  <span className="ml-2 text-orange-600 font-semibold">
                    ({uploadPreview.filter(s => s.isDuplicate).length} duplicates will be skipped)
                  </span>
                )}
              </p>
              
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border px-4 py-2 text-left">USN</th>
                      <th className="border px-4 py-2 text-left">Full Name</th>
                      <th className="border px-4 py-2 text-left">Email</th>
                      <th className="border px-4 py-2 text-left">Course</th>
                      <th className="border px-4 py-2 text-left">Year Level</th>
                      <th className="border px-4 py-2 text-left">Address</th>
                      <th className="border px-4 py-2 text-left">Default Password</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploadPreview.map((row) => (
                      <tr key={row.id} className={row.isDuplicate ? 'bg-orange-50 hover:bg-orange-100' : 'hover:bg-gray-50'}>
                        <td className="border px-4 py-2">
                          {row.studentNumber}
                          {row.isDuplicate && <span className="ml-2 text-xs text-orange-600 font-semibold">(Duplicate)</span>}
                        </td>
                        <td className="border px-4 py-2">{row.fullName}</td>
                        <td className="border px-4 py-2">{row.email}</td>
                        <td className="border px-4 py-2">{row.course || <span className="text-gray-400 italic">Not set</span>}</td>
                        <td className="border px-4 py-2">{row.yearLevel || <span className="text-gray-400 italic">Not set</span>}</td>
                        <td className="border px-4 py-2">{row.address || <span className="text-gray-400 italic">Not set</span>}</td>
                        <td className="border px-4 py-2 font-mono text-green-600 font-bold">
                          {row.isDuplicate ? <span className="text-orange-600">Will Skip</span> : 'stud123'}
                        </td>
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
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      <span>Registering Students...</span>
                    </>
                  ) : (
                    <span>Confirm & Register {uploadPreview.length} Students</span>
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

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-[#14225A] text-white p-8 rounded-t-2xl">
              <div className="relative z-10">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4">
                    <div className="bg-white/10 text-white rounded-2xl w-20 h-20 flex items-center justify-center">
                      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold mb-1">Add New Student</h2>
                      <p className="text-white/70 text-lg">Create a new student account</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowAddModal(false)} 
                    className="text-white hover:bg-white/10 rounded-full p-2 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={handleAddStudent} className="p-8">
              <div className="space-y-6">
                {/* Personal Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">USN *</label>
                      <input
                        type="text"
                        value={addForm.studentNumber}
                        onChange={(e) => {
                          setAddForm({...addForm, studentNumber: e.target.value});
                          if (validationErrors.studentNumber) {
                            const newErrors = {...validationErrors};
                            delete newErrors.studentNumber;
                            setValidationErrors(newErrors);
                          }
                        }}
                        placeholder="e.g., 202400001"
                        className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:bg-white outline-none transition-all duration-200 ${
                          validationErrors.studentNumber ? 'border-red-500' : 'border-gray-300 focus:border-[#14225A]'
                        }`}
                        required
                      />
                      {validationErrors.studentNumber && (
                        <p className="text-xs text-red-600 mt-1">{validationErrors.studentNumber}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name *</label>
                      <input
                        type="text"
                        value={addForm.fullName}
                        onChange={(e) => {
                          setAddForm({...addForm, fullName: e.target.value});
                          if (validationErrors.fullName) {
                            const newErrors = {...validationErrors};
                            delete newErrors.fullName;
                            setValidationErrors(newErrors);
                          }
                        }}
                        placeholder="e.g., Juan Dela Cruz"
                        className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:bg-white outline-none transition-all duration-200 ${
                          validationErrors.fullName ? 'border-red-500' : 'border-gray-300 focus:border-[#14225A]'
                        }`}
                        required
                      />
                      {validationErrors.fullName && (
                        <p className="text-xs text-red-600 mt-1">{validationErrors.fullName}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email Address *</label>
                    <input
                      type="email"
                      value={addForm.email}
                      onChange={(e) => {
                        setAddForm({...addForm, email: e.target.value});
                        if (validationErrors.email) {
                          const newErrors = {...validationErrors};
                          delete newErrors.email;
                          setValidationErrors(newErrors);
                        }
                      }}
                      placeholder="e.g., student@aclc.edu.ph"
                      className={`w-full px-4 py-3 bg-white border rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:bg-white outline-none transition-all duration-200 ${
                        validationErrors.email ? 'border-red-500' : 'border-gray-300 focus:border-[#14225A]'
                      }`}
                      required
                    />
                    {validationErrors.email && (
                      <p className="text-xs text-red-600 mt-1">{validationErrors.email}</p>
                    )}
                  </div>
                </div>

                {/* Academic Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                    Academic Information
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Course</label>
                      <select
                        value={addForm.course}
                        onChange={(e) => setAddForm({...addForm, course: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] focus:bg-white outline-none transition-all duration-200"
                        required
                      >
                        <option value="">Select course</option>
                        {COURSE_OPTIONS.map((course) => (
                          <option key={course} value={course}>{course}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Year Level</label>
                      <select
                        value={addForm.yearLevel}
                        onChange={(e) => setAddForm({...addForm, yearLevel: e.target.value})}
                        className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] focus:bg-white outline-none transition-all duration-200"
                        required
                      >
                        <option value="">Select year level</option>
                        {YEAR_LEVEL_OPTIONS.map((yearLevel) => (
                          <option key={yearLevel} value={yearLevel}>{yearLevel}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Contact Information Section */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Contact Information
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Complete Address</label>
                    <textarea
                      value={addForm.address}
                      onChange={(e) => setAddForm({...addForm, address: e.target.value})}
                      placeholder="Street, Barangay, City, Province"
                      className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#14225A]/20 focus:border-[#14225A] focus:bg-white outline-none transition-all duration-200 resize-none"
                      rows="3"
                    />
                  </div>
                </div>

                {/* Info Box */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <div className="bg-gray-100 rounded-full p-2 mt-0.5">
                      <svg className="w-5 h-5 text-[#14225A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 mb-1">Default Password</p>
                      <p className="text-sm text-gray-600">The student will be created with default password <span className="font-mono font-bold">stud123</span> and will receive a welcome email with their login credentials.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 mt-8 pt-6 border-t border-gray-200">
                <button
                  type="submit"
                  disabled={isAdding}
                  className="flex-1 px-6 py-3 bg-[#14225A] text-white rounded-xl hover:bg-[#0F1B47] font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAdding ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                      <span>Adding Student...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Add Student</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={isAdding}
                  className="px-8 py-3 bg-white border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-semibold transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, type: '', studentId: null })}
        onConfirm={() => {
          if (confirmDialog.type === 'delete') {
            handleDeleteStudent(confirmDialog.studentId);
          } else if (confirmDialog.type === 'reset') {
            handleResetPassword(confirmDialog.studentId);
          }
        }}
        title={confirmDialog.type === 'delete' ? 'Delete Student?' : 'Reset Password?'}
        message={
          confirmDialog.type === 'delete'
            ? 'Are you sure you want to delete this student? This will also delete all their payments and fee records. This action cannot be undone.'
            : 'Reset this student\'s password to the default "stud123"? The student will need to change it on next login.'
        }
        confirmText={confirmDialog.type === 'delete' ? 'Delete' : 'Reset'}
        type={confirmDialog.type === 'delete' ? 'danger' : 'warning'}
      />
    </div>
  );
}

export default AdminStudentsPage;

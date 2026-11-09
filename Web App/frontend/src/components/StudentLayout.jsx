import StudentSidebar from './StudentSidebar';

function StudentLayout({ children }) {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <StudentSidebar />
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

export default StudentLayout;

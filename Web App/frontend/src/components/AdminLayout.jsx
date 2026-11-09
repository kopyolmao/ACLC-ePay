import AdminSidebar from './AdminSidebar';

function AdminLayout({ children }) {
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <AdminSidebar />
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

export default AdminLayout;

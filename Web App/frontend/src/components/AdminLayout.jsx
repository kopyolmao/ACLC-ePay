import AdminSidebar from './AdminSidebar';

function AdminLayout({ children }) {
  return (
    <div className="flex h-screen bg-[#F8F9FC] overflow-hidden">
      <AdminSidebar />
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

export default AdminLayout;

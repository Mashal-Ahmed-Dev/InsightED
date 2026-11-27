// // import { useState } from "react";
// // import useUsers from "../../../hooks/useUsers";
// // import SearchControls from "../../../components/SearchControls";
// // import DashboardTable from "../../../components/DashboardTable";
// // import Pagination from "../../../components/Pagination";
// // import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
// // import Toast from "../../../components/Toast";
// // import AddAccountModal from "../../../components/AddAccountModal";
// // import UpdateAccountModal from "../../../components/UpdateAccountModal";
// // import { Edit, Trash2, Plus, Shield } from "lucide-react";

// // export default function ManageAccounts() {
// //   const { data, loading, error, params, setParams, reload } = useUsers();
// //   const [deleteTarget, setDeleteTarget] = useState(null);
// //   const [toast, setToast] = useState(null);
// //   const [addModalOpen, setAddModalOpen] = useState(false);
// //   const [updateModalOpen, setUpdateModalOpen] = useState(false);
// //   const [updateUserId, setUpdateUserId] = useState(null);

// //   const handleSearch = (value) => {
// //     setParams((prev) => ({ ...prev, page: 1, value, filterBy: "username" }));
// //   };

// //   const handleLimitChange = (limit) => {
// //     setParams((prev) => ({ ...prev, limit, page: 1 }));
// //   };

// //   const handlePageChange = (page) => {
// //     setParams((prev) => ({ ...prev, page }));
// //   };

// //   const handleConfirmDelete = async () => {
// //     if (!deleteTarget) return;
// //     try {
// //       // Assuming deleteUser is imported
// //       const { deleteUser } = await import("../../../api/usersApi");
// //       await deleteUser(deleteTarget.userId);
// //       setToast({ type: "success", message: "User deleted successfully" });
// //       setDeleteTarget(null);
// //       reload();
// //     } catch (err) {
// //       setToast({ type: "error", message: "Failed to delete user" });
// //     }
// //   };

// //   const handleAddSuccess = () => {
// //     setToast({ type: "success", message: "User added successfully" });
// //     reload();
// //   };

// //   const handleUpdateSuccess = () => {
// //     setToast({ type: "success", message: "User updated successfully" });
// //     reload();
// //   };

// //   // Ensure data is always defined
// //   const users = (data?.data || []).map(u => ({ ...u, isActive: u.isActive ? "Yes" : "No" }));
// //   const page = data?.page || 1;
// //   const totalPages = data?.totalPages || 1;

// //   const columns = [
// //     { key: "userId", label: "User ID" },
// //     { key: "username", label: "Username" },
// //     { key: "name", label: "Name" },
// //     { key: "role", label: "Role" },
// //     { key: "isActive", label: "Active" },
// //   ];

// //   const actions = [
// //     { icon: Edit, onClick: (u) => { setUpdateUserId(u.userId); setUpdateModalOpen(true); }, title: "Edit", className: "text-primary hover:text-primary-dark p-1" },
// //     { icon: Trash2, onClick: (u) => setDeleteTarget(u), title: "Delete", className: "text-red-500 hover:text-red-700 p-1" },
// //   ];

// //   if (loading) return (
// //     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
// //       <div className="max-w-7xl mx-auto">
// //         <div className="bg-white rounded-xl shadow-lg p-8">
// //           <p className="text-gray-500 text-center">Loading...</p>
// //         </div>
// //       </div>
// //     </div>
// //   );

// //   if (error) return (
// //     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
// //       <div className="max-w-7xl mx-auto">
// //         <div className="bg-white rounded-xl shadow-lg p-8">
// //           <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
// //             Error: {error}
// //           </div>
// //         </div>
// //       </div>
// //     </div>
// //   );

// //   return (
// //     <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
// //       <div className="max-w-7xl mx-auto">
// //         <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
// //           <div className="flex items-center justify-between mb-6">
// //             <div className="flex items-center">
// //               <Shield className="h-8 w-8 text-indigo-600 mr-3" />
// //               <h1 className="text-3xl font-bold text-gray-900">Manage Accounts</h1>
// //             </div>
// //             <button
// //               onClick={() => setAddModalOpen(true)}
// //               className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
// //             >
// //               <Plus className="h-5 w-5 mr-2" />
// //               Create New Account
// //             </button>
// //           </div>

// //           <div className="mb-8">
// //             <SearchControls onSearch={handleSearch} onLimitChange={handleLimitChange} />
// //           </div>

// //           <div className="bg-white rounded-xl shadow-lg overflow-hidden">
// //             <div className="px-6 py-4 border-b border-gray-200">
// //               <h3 className="text-lg font-medium text-gray-900">Users</h3>
// //             </div>
// //             <DashboardTable columns={columns} data={users} actions={actions} />

// //             {totalPages > 1 && (
// //               <div className="px-6 py-4 border-t border-gray-200">
// //                 <Pagination
// //                   page={page}
// //                   totalPages={totalPages}
// //                   onPageChange={handlePageChange}
// //                 />
// //               </div>
// //             )}
// //           </div>
// //         </div>

// //         {deleteTarget && (
// //           <ConfirmDeleteModal
// //             item={deleteTarget}
// //             itemName={deleteTarget.name}
// //             onCancel={() => setDeleteTarget(null)}
// //             onConfirm={handleConfirmDelete}
// //           />
// //         )}

// //         {addModalOpen && (
// //           <AddAccountModal
// //             isOpen={addModalOpen}
// //             onClose={() => setAddModalOpen(false)}
// //             onSuccess={() => {
// //               setAddModalOpen(false);
// //               handleAddSuccess();
// //             }}
// //           />
// //         )}

// //         {updateModalOpen && (
// //           <UpdateAccountModal
// //             isOpen={updateModalOpen}
// //             onClose={() => setUpdateModalOpen(false)}
// //             userId={updateUserId}
// //             onSuccess={() => {
// //               setUpdateModalOpen(false);
// //               handleUpdateSuccess();
// //             }}
// //           />
// //         )}

// //         {toast && (
// //           <Toast
// //             type={toast.type}
// //             message={toast.message}
// //             onClose={() => setToast(null)}
// //           />
// //         )}
// //       </div>
// //     </div>
// //   );
// // }
// import { useState } from "react";
// import useUsers from "../../../hooks/useUsers";
// import SearchControls from "../../../components/SearchControls";
// import DashboardTable from "../../../components/DashboardTable";
// import Pagination from "../../../components/Pagination";
// import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
// import Toast from "../../../components/Toast";
// import AddAccountModal from "../../../components/AddAccountModal";
// import UpdateAccountModal from "../../../components/UpdateAccountModal";
// import { Edit, Trash2, Plus, Upload } from "lucide-react";

// export default function ManageAccounts() {
//   const { data, loading, error, params, setParams, reload } = useUsers();

//   const [deleteTarget, setDeleteTarget] = useState(null);
//   const [toast, setToast] = useState(null);
//   const [addModalOpen, setAddModalOpen] = useState(false);
//   const [updateModalOpen, setUpdateModalOpen] = useState(false);
//   const [updateUserId, setUpdateUserId] = useState(null);

//   /* ---------------- SEARCH ---------------- */

//   const handleSearch = (value) => {
//     setParams((prev) => ({
//       ...prev,
//       page: 1,
//       value,
//       filterBy: "username",
//     }));
//   };

//   /* ---------------- PAGINATION ---------------- */

//   const handlePageChange = (page) => {
//     setParams((prev) => ({ ...prev, page }));
//   };

//   /* ---------------- DELETE ---------------- */

//   const handleConfirmDelete = async () => {
//     if (!deleteTarget) return;

//     try {
//       const { deleteUser } = await import("../../../api/usersApi");
//       await deleteUser(deleteTarget.userId);
//       setToast({ type: "success", message: "User deleted successfully" });
//       setDeleteTarget(null);
//       reload();
//     } catch {
//       setToast({ type: "error", message: "Failed to delete user" });
//     }
//   };

//   const handleAddSuccess = () => {
//     setToast({ type: "success", message: "User added successfully" });
//     reload();
//   };

//   const handleUpdateSuccess = () => {
//     setToast({ type: "success", message: "User updated successfully" });
//     reload();
//   };

//   /* ---------------- DATA ---------------- */

//   const users = (data?.data || []).map((u) => ({
//     ...u,
//     isActive: u.isActive ? "Yes" : "No",
//   }));

//   const columns = [
//     { key: "userId", label: "USER ID" },
//     { key: "username", label: "USERNAME" },
//     { key: "name", label: "NAME" },
//     { key: "role", label: "ROLE" },
//     { key: "isActive", label: "ACTIVE" },
//   ];

//   const actions = [
//     {
//       icon: Edit,
//       title: "Edit",
//       className: "text-gray-600 hover:text-blue-600",
//       onClick: (u) => {
//         setUpdateUserId(u.userId);
//         setUpdateModalOpen(true);
//       },
//     },
//     {
//       icon: Trash2,
//       title: "Delete",
//       className: "text-red-500 hover:text-red-700",
//       onClick: (u) => setDeleteTarget(u),
//     },
//   ];

//   /* ---------------- UI ---------------- */

//   return (
//     <div className="min-h-screen bg-gray-50 p-6">
//       <div className="max-w-7xl mx-auto">

//         {/* HEADER */}
//         <div className="flex items-center justify-between mb-6">
//           <div>
//             <h1 className="text-3xl font-bold text-gray-900">
//               Manage Accounts
//             </h1>
//             <p className="text-gray-500 mt-1">
//               View and manage user access roles and permissions
//             </p>
//           </div>

//           <div className="flex items-center gap-3">
//             {/* IMPORT */}
//             <button
//               type="button"
//               className="inline-flex items-center gap-2 px-4 py-2.5
//                          rounded-lg border border-gray-300
//                          text-sm font-medium text-gray-700
//                          hover:bg-gray-100 transition"
//             >
//               <Upload size={16} />
//               Import
//             </button>

//             {/* CREATE */}
//             <button
//               onClick={() => setAddModalOpen(true)}
//               className="inline-flex items-center gap-2 px-5 py-2.5
//                          rounded-lg bg-blue-600 text-white
//                          text-sm font-semibold hover:bg-blue-700 transition"
//             >
//               <Plus size={16} />
//               Create New Account
//             </button>
//           </div>
//         </div>

//         {/* SEARCH */}
//         <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
//           <SearchControls onSearch={handleSearch} />
//         </div>

//         {/* TABLE */}
//         <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">

//           {loading && (
//             <p className="p-6 text-center text-gray-500">Loading…</p>
//           )}

//           {error && (
//             <p className="p-6 text-center text-red-600">
//               Error: {error}
//             </p>
//           )}

//           {!loading && !error && (
//             <>
//               <DashboardTable
//                 columns={columns}
//                 data={users}
//                 actions={actions}
//               />

//               {/* PAGINATION — ALWAYS RENDERED */}
//               <div className="px-6 py-4 border-t border-gray-200
//                               flex flex-col md:flex-row
//                               md:items-center md:justify-between gap-4">

//                 {/* PAGE SIZE */}
//                 <select
//                   value={params.limit}
//                   onChange={(e) =>
//                     setParams((prev) => ({
//                       ...prev,
//                       limit: Number(e.target.value),
//                       page: 1,
//                     }))
//                   }
//                   className="w-28 border border-gray-200 rounded-lg px-3 py-2 text-sm
//                              focus:outline-none focus:ring-2 focus:ring-blue-500"
//                 >
//                   <option value={5}>5 / page</option>
//                   <option value={10}>10 / page</option>
//                   <option value={20}>20 / page</option>
//                 </select>

//                 <Pagination
//                   page={data?.page || 1}
//                   totalPages={data?.totalPages || 1}
//                   limit={params.limit}
//                   total={data?.total || 0}
//                   onPageChange={handlePageChange}
//                 />
//               </div>
//             </>
//           )}
//         </div>

//         {/* MODALS */}
//         {deleteTarget && (
//           <ConfirmDeleteModal
//             item={deleteTarget}
//             itemName={deleteTarget.name}
//             onCancel={() => setDeleteTarget(null)}
//             onConfirm={handleConfirmDelete}
//           />
//         )}

//         {addModalOpen && (
//           <AddAccountModal
//             isOpen={addModalOpen}
//             onClose={() => setAddModalOpen(false)}
//             onSuccess={() => {
//               setAddModalOpen(false);
//               handleAddSuccess();
//             }}
//           />
//         )}

//         {updateModalOpen && (
//           <UpdateAccountModal
//             isOpen={updateModalOpen}
//             onClose={() => setUpdateModalOpen(false)}
//             userId={updateUserId}
//             onSuccess={() => {
//               setUpdateModalOpen(false);
//               handleUpdateSuccess();
//             }}
//           />
//         )}

//         {toast && (
//           <Toast
//             type={toast.type}
//             message={toast.message}
//             onClose={() => setToast(null)}
//           />
//         )}
//       </div>
//     </div>
//   );
// }

import { useState, useMemo } from "react";
import useUsers from "../../../hooks/useUsers";
import SearchControls from "../../../components/SearchControls";
import DashboardTable from "../../../components/DashboardTable";
import Pagination from "../../../components/Pagination";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import Toast from "../../../components/Toast";
import AddAccountModal from "../../../components/AddAccountModal";
import UpdateAccountModal from "../../../components/UpdateAccountModal";
import StatsCard from "../../../components/StatsCard";


import {
  Edit,
  Trash2,
  Plus,
  Upload,
  Users,
  Shield,
  UserCheck,
  UserX,
  Crown,
} from "lucide-react";

export default function ManageAccounts() {
  const { data, loading, error, params, setParams, reload } = useUsers();

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateUserId, setUpdateUserId] = useState(null);

  /* ---------------- SEARCH ---------------- */
  const handleSearch = (value) => {
    setParams((prev) => ({
      ...prev,
      page: 1,
      search: value,   // generic search key
    }));
  };

  const handlePageChange = (page) => {
    setParams((prev) => ({ ...prev, page }));
  };

  /* ---------------- DATA ---------------- */
  const users = data?.data || [];

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === "admin").length;
    const masters = users.filter((u) => u.role === "master").length;
    const active = users.filter((u) => u.isActive).length;
    const inactive = users.filter((u) => !u.isActive).length;
    return { total, admins, masters, active, inactive };
  }, [users]);

  const tableData = users.map((u) => ({
    ...u,
    isActive: u.isActive ? "Yes" : "No",
  }));

  const columns = [
    { key: "userId", label: "USER ID" },
    { key: "username", label: "USERNAME" },
    { key: "name", label: "NAME" },
    { key: "role", label: "ROLE" },
    { key: "isActive", label: "ACTIVE" },
  ];

  const actions = [
    {
      icon: Edit,
      title: "Edit",
      className: "text-gray-500 hover:text-blue-600",
      onClick: (u) => {
        setUpdateUserId(u.userId);
        setUpdateModalOpen(true);
      },
    },
    {
      icon: Trash2,
      title: "Delete",
      className: "text-red-500 hover:text-red-700",
      onClick: (u) => setDeleteTarget(u),
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100 font-sans">

      {/* FIXED TOP NAVBAR */}
      <div className="fixed top-0 left-64 z-40 bg-white border-b border-gray-200 px-6 py-3" style={{ width: "calc(100% - 16rem)" }}>
        <div className="text-sm text-gray-500">
          <span className="font-medium text-gray-700">Master Admin</span> /{" "}
          <span className="text-gray-400">Manage Accounts</span>
        </div>
      </div>

      {/* PAGE CONTENT (offset for fixed navbar) */}
      <div className="pt-16 p-6 max-w-7xl mx-auto">

        {/* HEADER */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900 tracking-tight">
              Manage Accounts
            </h1>
            <p className="text-gray-500 mt-1">
              View and manage user access roles and permissions
            </p>
          </div>

          <div className="flex gap-3">


            <button
              onClick={() => setAddModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 shadow-sm active:scale-[0.97] transition"
            >
              <Plus size={16} />
              Create New Account
            </button>
          </div>
        </div>

        {/* STATS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatsCard label="Total Accounts" value={stats.total} icon={Users} iconBg="bg-blue-600" />
          <StatsCard label="Admin Accounts" value={stats.admins} icon={Shield} iconBg="bg-indigo-600" />
          <StatsCard label="Master Admins" value={stats.masters} icon={Crown} iconBg="bg-purple-600" />
          <StatsCard label="Active Accounts" value={stats.active} icon={UserCheck} iconBg="bg-green-600" />
          <StatsCard label="Inactive Accounts" value={stats.inactive} icon={UserX} iconBg="bg-red-600" />
        </div>

        {/* SEARCH */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 shadow-sm">
          <SearchControls onSearch={handleSearch} />
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {loading && <p className="p-6 text-center text-gray-500">Loading…</p>}
          {error && <p className="p-6 text-center text-red-600">{error}</p>}

          {!loading && !error && (
            <>
              <DashboardTable
                columns={columns}
                data={tableData}
                actions={actions}
              />

              <div className="px-6 py-4 border-t border-gray-200 flex justify-end bg-gray-50">
                <Pagination
                  page={data?.page || 1}
                  totalPages={data?.totalPages || 1}
                  onPageChange={handlePageChange}
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* MODALS */}
      {deleteTarget && (
        <ConfirmDeleteModal
          item={deleteTarget}
          itemName={deleteTarget.name}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            const { deleteUser } = await import("../../../api/usersApi");
            await deleteUser(deleteTarget.userId);
            reload();
            setDeleteTarget(null);
          }}
        />
      )}

      {addModalOpen && (
        <AddAccountModal
          isOpen
          onClose={() => setAddModalOpen(false)}
          onSuccess={() => {
            setAddModalOpen(false);
            reload();
          }}
        />
      )}

      {updateModalOpen && (
        <UpdateAccountModal
          isOpen
          userId={updateUserId}
          onClose={() => setUpdateModalOpen(false)}
          onSuccess={() => {
            setUpdateModalOpen(false);
            reload();
          }}
        />
      )}

      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

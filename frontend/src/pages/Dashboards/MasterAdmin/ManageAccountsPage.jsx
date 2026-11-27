// import React, { useEffect, useState, useCallback, useMemo } from "react";
// import { fetchUsers, deleteUser } from "../../../api/usersApi";
// import UsersTable from "./UsersTable";
// import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
// import Toast from "../../../components/Toast";
// import AddAccountModal from "../../../components/AddAccountModal";
// import UpdateAccountModal from "../../../components/UpdateAccountModal";

// export default function ManageAccountsPage() {
//   const [allUsers, setAllUsers] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState(null);
//   const [deleteTarget, setDeleteTarget] = useState(null);
//   const [toast, setToast] = useState(null);
//   const [addModalOpen, setAddModalOpen] = useState(false);
//   const [updateModalOpen, setUpdateModalOpen] = useState(false);
//   const [updateUserId, setUpdateUserId] = useState(null);

//   // New states for filters and pagination
//   const [search, setSearch] = useState("");
//   const [roleFilter, setRoleFilter] = useState("all");
//   const [statusFilter, setStatusFilter] = useState("all");
//   const [page, setPage] = useState(1);
//   const limit = 10;

//   const loadUsers = useCallback(async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const params = {};
//       if (roleFilter !== "all") params.role = roleFilter;
//       if (statusFilter !== "all") params.status = statusFilter;
//       const data = await fetchUsers(params);
//       setAllUsers(data.data);
//     } catch (err) {
//       setError("Failed to load users.");
//     } finally {
//       setLoading(false);
//     }
//   }, [roleFilter, statusFilter]);

//   useEffect(() => {
//     loadUsers();
//   }, [loadUsers]);

//   // Polling for real-time updates every 5 seconds
//   useEffect(() => {
//     const interval = setInterval(() => {
//       loadUsers();
//     }, 5000);
//     return () => clearInterval(interval);
//   }, [loadUsers]);

//   // Filter and paginate users client-side
//   const filteredUsers = useMemo(() => {
//     let filtered = allUsers;
//     if (search) {
//       const lowerSearch = search.toLowerCase();
//       filtered = filtered.filter(
//         (u) =>
//           u.username.toLowerCase().includes(lowerSearch) ||
//           u.role.toLowerCase().includes(lowerSearch) ||
//           u.name.toLowerCase().includes(lowerSearch)
//       );
//     }
//     return filtered;
//   }, [allUsers, search]);

//   const totalPages = Math.ceil(filteredUsers.length / limit);
//   const users = filteredUsers.slice((page - 1) * limit, page * limit);

//   const handleConfirmDelete = async () => {
//     if (!deleteTarget) return;
//     try {
//       await deleteUser(deleteTarget.userId);
//       setToast({ type: "success", message: "User deleted successfully" });
//       setDeleteTarget(null);
//       loadUsers();
//     } catch (err) {
//       setToast({ type: "error", message: "Failed to delete user" });
//     }
//   };

//   const handleAddSuccess = () => {
//     setToast({ type: "success", message: "User added successfully" });
//     loadUsers();
//   };

//   const handleUpdateSuccess = () => {
//     setToast({ type: "success", message: "User updated successfully" });
//     loadUsers();
//   };

//   const handlePrevPage = () => {
//     if (page > 1) setPage(page - 1);
//   };

//   const handleNextPage = () => {
//     if (page < totalPages) setPage(page + 1);
//   };

//   return (
//     <div className="p-4 max-w-6xl mx-auto">
//       <h1 className="text-2xl font-semibold mb-4 flex justify-between items-center">
//         Manage Accounts
//         <button
//           onClick={() => setAddModalOpen(true)}
//           className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
//         >
//           Add Account
//         </button>
//       </h1>

//       {/* Filters */}
//       <div className="mb-4 flex flex-wrap gap-4 items-center">
//         <input
//           type="text"
//           placeholder="Search by username, name or role"
//           value={search}
//           onChange={(e) => {
//             setPage(1);
//             setSearch(e.target.value);
//           }}
//           className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring focus:border-blue-500"
//         />
//         <select
//           value={roleFilter}
//           onChange={(e) => {
//             setPage(1);
//             setRoleFilter(e.target.value);
//           }}
//           className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring focus:border-blue-500"
//         >
//           <option value="all">All Roles</option>
//           <option value="admin">Admin</option>
//           <option value="master">Master</option>
//         </select>
//         <select
//           value={statusFilter}
//           onChange={(e) => {
//             setPage(1);
//             setStatusFilter(e.target.value);
//           }}
//           className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring focus:border-blue-500"
//         >
//           <option value="all">All Statuses</option>
//           <option value="active">Active</option>
//           <option value="inactive">Inactive</option>
//         </select>
//       </div>

//       {loading && <p>Loading users…</p>}
//       {error && <p className="text-red-600">{error}</p>}
//       {!loading && !error && (
//         <>
//           <UsersTable
//             users={users}
//             onDelete={(u) => setDeleteTarget(u)}
//             onEdit={(u) => {
//               setUpdateUserId(u.userId);
//               setUpdateModalOpen(true);
//             }}
//           />
//           {/* Pagination Controls */}
//           {totalPages > 1 && (
//             <div className="mt-4 flex justify-center items-center gap-4">
//               <button
//                 onClick={handlePrevPage}
//                 disabled={page === 1}
//                 className={`px-3 py-1 rounded border ${
//                   page === 1
//                     ? "bg-gray-200 cursor-not-allowed"
//                     : "bg-white hover:bg-gray-100"
//                 }`}
//               >
//                 Prev
//               </button>
//               <span>
//                 Page {page} of {totalPages}
//               </span>
//               <button
//                 onClick={handleNextPage}
//                 disabled={page === totalPages}
//                 className={`px-3 py-1 rounded border ${
//                   page === totalPages
//                     ? "bg-gray-200 cursor-not-allowed"
//                     : "bg-white hover:bg-gray-100"
//                 }`}
//               >
//                 Next
//               </button>
//             </div>
//           )}
//         </>
//       )}

//       {deleteTarget && (
//         <ConfirmDeleteModal
//           item={deleteTarget}
//           itemName={deleteTarget.name}
//           onCancel={() => setDeleteTarget(null)}
//           onConfirm={handleConfirmDelete}
//         />
//       )}
//       {addModalOpen && (
//         <AddAccountModal
//           isOpen={addModalOpen}
//           onClose={() => setAddModalOpen(false)}
//           onSuccess={() => {
//             setAddModalOpen(false);
//             handleAddSuccess();
//           }}
//         />
//       )}
//       {updateModalOpen && (
//         <UpdateAccountModal
//           isOpen={updateModalOpen}
//           onClose={() => setUpdateModalOpen(false)}
//           userId={updateUserId}
//           onSuccess={() => {
//             setUpdateModalOpen(false);
//             handleUpdateSuccess();
//           }}
//         />
//       )}
//       {toast && (
//         <Toast
//           type={toast.type}
//           message={toast.message}
//           onClose={() => setToast(null)}
//         />
//       )}
//     </div>
//   );
// }
import React, { useEffect, useState, useCallback, useMemo } from "react";
import { fetchUsers, deleteUser } from "../../../api/usersApi";
import UsersTable from "./UsersTable";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import Toast from "../../../components/Toast";
import AddAccountModal from "../../../components/AddAccountModal";
import UpdateAccountModal from "../../../components/UpdateAccountModal";

export default function ManageAccountsPage() {
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateUserId, setUpdateUserId] = useState(null);

  // Filters & pagination
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const limit = 10;

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (roleFilter !== "all") params.role = roleFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      const data = await fetchUsers(params);
      setAllUsers(data.data);
    } catch {
      setError("Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Polling
  useEffect(() => {
    const interval = setInterval(loadUsers, 5000);
    return () => clearInterval(interval);
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    let filtered = allUsers;
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.username.toLowerCase().includes(s) ||
          u.name.toLowerCase().includes(s) ||
          u.role.toLowerCase().includes(s)
      );
    }
    return filtered;
  }, [allUsers, search]);

  const totalPages = Math.ceil(filteredUsers.length / limit);
  const users = filteredUsers.slice((page - 1) * limit, page * limit);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.userId);
      setToast({ type: "success", message: "User deleted successfully" });
      setDeleteTarget(null);
      loadUsers();
    } catch {
      setToast({ type: "error", message: "Failed to delete user" });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* HEADER */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Manage Accounts
            </h1>
            <p className="text-gray-500 mt-1">
              View and manage user access roles and permissions.
            </p>
          </div>

          <button
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg
                       bg-blue-600 text-white text-sm font-semibold
                       hover:bg-blue-700 transition"
          >
            + Create New Account
          </button>
        </div>

        {/* FILTERS */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              placeholder="Search by name, ID, or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="flex-1 rounded-lg border border-gray-200 px-4 py-2.5
                         text-sm text-gray-900 placeholder-gray-400
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="master">Master</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-xl border border-gray-200">
          {loading && (
            <p className="p-6 text-center text-gray-500">Loading users…</p>
          )}
          {error && (
            <p className="p-6 text-center text-red-600">{error}</p>
          )}
          {!loading && !error && (
            <>
              <UsersTable
                users={users}
                onDelete={(u) => setDeleteTarget(u)}
                onEdit={(u) => {
                  setUpdateUserId(u.userId);
                  setUpdateModalOpen(true);
                }}
              />

              {totalPages > 1 && (
                <div className="p-4 flex justify-center items-center gap-4 text-sm">
                  <button
                    onClick={() => page > 1 && setPage(page - 1)}
                    disabled={page === 1}
                    className={`px-3 py-1.5 rounded-md ${page === 1
                        ? "text-gray-300 cursor-not-allowed"
                        : "text-gray-700 hover:bg-gray-100"
                      }`}
                  >
                    Previous
                  </button>

                  <span className="text-gray-600">
                    Page <span className="font-medium">{page}</span> of{" "}
                    <span className="font-medium">{totalPages}</span>
                  </span>

                  <button
                    onClick={() => page < totalPages && setPage(page + 1)}
                    disabled={page === totalPages}
                    className={`px-3 py-1.5 rounded-md ${page === totalPages
                        ? "text-gray-300 cursor-not-allowed"
                        : "text-gray-700 hover:bg-gray-100"
                      }`}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* MODALS & TOASTS */}
      {deleteTarget && (
        <ConfirmDeleteModal
          item={deleteTarget}
          itemName={deleteTarget.name}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {addModalOpen && (
        <AddAccountModal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          onSuccess={() => {
            setAddModalOpen(false);
            setToast({ type: "success", message: "User added successfully" });
            loadUsers();
          }}
        />
      )}

      {updateModalOpen && (
        <UpdateAccountModal
          isOpen={updateModalOpen}
          onClose={() => setUpdateModalOpen(false)}
          userId={updateUserId}
          onSuccess={() => {
            setUpdateModalOpen(false);
            setToast({ type: "success", message: "User updated successfully" });
            loadUsers();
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

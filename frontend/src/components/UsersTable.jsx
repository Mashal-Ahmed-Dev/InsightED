export default function UsersTable({ users, loading, error, onPageChange, page, totalPages, onDelete, onEdit }) {
  if (loading) return <p className="text-gray-500">Loading...</p>;
  if (error) return <p className="text-red-600">Error: {error}</p>;
  if (users.length === 0) return <p className="text-gray-500">No users found.</p>;

  return (
    <div>
      <table className="w-full border border-gray-300 mb-4">
        <thead className="bg-gray-100">
          <tr>
            <th className="border p-2 text-left">User ID</th>
            <th className="border p-2 text-left">Username</th>
            <th className="border p-2 text-left">Name</th>
            <th className="border p-2 text-left">Role</th>
            <th className="border p-2 text-left">Active</th>
            {(onDelete || onEdit) && <th className="border p-2 text-left">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.userId}>
              <td className="border p-2">{u.userId}</td>
              <td className="border p-2">{u.username}</td>
              <td className="border p-2">{u.name}</td>
              <td className="border p-2">{u.role}</td>
              <td className="border p-2">{u.isActive ? "Yes" : "No"}</td>
              {(onDelete || onEdit) && (
                <td className="border p-2 flex gap-2">
                  {onEdit && (
                    <button
                      className="text-blue-600 hover:underline"
                      onClick={() => onEdit(u)}
                    >
                      Edit
                    </button>
                  )}
                  {onDelete && (
                    <button
                      className="text-red-600 hover:underline"
                      onClick={() => onDelete(u)}
                    >
                      Delete
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-between items-center">
        <button
          className="px-3 py-1 border rounded disabled:opacity-50"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Prev
        </button>
        <span>
          Page {page} of {totalPages}
        </span>
        <button
          className="px-3 py-1 border rounded disabled:opacity-50"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
}

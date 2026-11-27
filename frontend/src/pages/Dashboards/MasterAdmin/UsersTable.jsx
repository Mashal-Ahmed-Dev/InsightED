import React from "react";

export default function UsersTable({ users, onDelete, onEdit }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-gray-200 rounded-lg shadow-sm">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left text-sm font-medium">User ID</th>
            <th className="px-4 py-2 text-left text-sm font-medium">Name</th>
            <th className="px-4 py-2 text-left text-sm font-medium">Email</th>
            <th className="px-4 py-2 text-left text-sm font-medium">Role</th>
            <th className="px-4 py-2 text-left text-sm font-medium">Active</th>
            <th className="px-4 py-2 text-right text-sm font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 && (
            <tr>
              <td
                colSpan="7"
                className="text-center py-6 text-gray-500 text-sm"
              >
                No users found
              </td>
            </tr>
          )}
          {users.map((u) => (
            <tr key={u._id} className="border-t">
              <td className="px-4 py-2 text-sm">{u.userId}</td>
              <td className="px-4 py-2 text-sm">{u.name}</td>
              <td className="px-4 py-2 text-sm">{u.username}</td>
              <td className="px-4 py-2 text-sm capitalize">{u.role}</td>
              <td className="px-4 py-2 text-sm">
                {u.isActive ? "Active" : "Inactive"}
              </td>
              <td className="px-4 py-2 text-right flex gap-2 justify-end">
                <button
                  className="text-blue-600 hover:underline text-sm"
                  onClick={() => onEdit(u)}
                  aria-label={`Edit ${u.name}`}
                >
                  Edit
                </button>
                <button
                  className="text-red-600 hover:underline text-sm"
                  onClick={() => onDelete(u)}
                  aria-label={`Delete ${u.name}`}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

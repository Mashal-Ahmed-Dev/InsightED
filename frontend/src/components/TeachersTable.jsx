import { Edit, Trash2 } from "lucide-react";

export default function TeachersTable({ teachers, onEdit, onDelete }) {
  if (teachers.length === 0) return <p className="text-gray-500">No teachers found.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-gray-300">
        <thead className="bg-gray-100">
          <tr>
            <th className="border p-2 text-left">CNIC</th>
            <th className="border p-2 text-left">Name</th>
            <th className="border p-2 text-left">Department</th>
            <th className="border p-2 text-left">Designation</th>
            <th className="border p-2 text-left">Program</th>
            <th className="border p-2 text-left">Username</th>
            <th className="border p-2 text-left">Role</th>
            <th className="border p-2 text-left">Status</th>
            <th className="border p-2 text-left">Actions</th>
          </tr>
        </thead>
        <tbody>
          {teachers.map((teacher) => (
            <tr key={teacher.userId}>
              <td className="border p-2">{teacher.userId}</td>
              <td className="border p-2">{teacher.name}</td>
              <td className="border p-2">{teacher.department}</td>
              <td className="border p-2">{teacher.designation}</td>
              <td className="border p-2">{teacher.program}</td>
              <td className="border p-2">{teacher.username}</td>
              <td className="border p-2">{teacher.role}</td>
              <td className="border p-2">{teacher.status}</td>
              <td className="border p-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => onEdit(teacher)}
                    className="p-1 text-blue-600 hover:text-blue-800"
                    title="Edit"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(teacher)}
                    className="p-1 text-red-600 hover:text-red-800"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

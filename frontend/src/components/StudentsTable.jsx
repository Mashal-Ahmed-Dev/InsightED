import { Edit, Trash2 } from "lucide-react";

export default function StudentsTable({ students, onUpdate, onDelete }) {
  if (students.length === 0) return <p className="text-gray-500">No students found.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
        <thead className="bg-gray-50">
          <tr>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Student Registration Number</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Name</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Program</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Department</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Batch</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">UserId</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Username</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Role</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Status</th>
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student, idx) => (
            <tr
              key={student.userId}
              className={`transition-colors duration-200 ${
                idx % 2 === 0 ? "bg-white" : "bg-gray-50"
              } hover:bg-primary/10`}
            >
              <td className="border-b p-3 text-sm text-gray-800">{student.registrationNumber}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.name}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.program}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.department}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.batch}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.userId}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.username}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.role}</td>
              <td className="border-b p-3 text-sm text-gray-800">{student.status}</td>
              <td className="border-b p-3 flex gap-3">
                <button
                  onClick={() => onUpdate(student)}
                  className="text-primary hover:text-primary-dark p-1"
                  title="Update"
                >
                  <Edit size={18} />
                </button>
                <button
                  onClick={() => onDelete(student)}
                  className="text-red-500 hover:text-red-700 p-1"
                  title="Delete"
                >
                  <Trash2 size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

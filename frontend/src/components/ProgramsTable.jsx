import React from "react";
import { Edit, Trash2 } from "lucide-react";

export default function ProgramsTable({ programs, onEdit, onDelete }) {
  const columns = [
    { key: "programId", label: "Program ID" },
    { key: "programName", label: "Program Name" },
    { key: "department", label: "Department" },
    { key: "level", label: "Level" },
    { key: "status", label: "Status" },
    { key: "startingYear", label: "Starting Year" },
    { key: "semester", label: "Semester" },
  ];

  const actions = [
    {
      icon: Edit,
      onClick: onEdit,
      title: "Edit",
      className: "text-primary hover:text-primary-dark p-1",
    },
    {
      icon: Trash2,
      onClick: onDelete,
      title: "Delete",
      className: "text-red-500 hover:text-red-700 p-1",
    },
  ];

  if (programs.length === 0) return <p className="text-gray-500">No programs found.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
        <thead className="bg-gray-50">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="border-b p-3 text-left text-sm font-semibold text-gray-700">
                {col.label}
              </th>
            ))}
            <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Actions</th>
          </tr>
        </thead>
        <tbody>
          {programs.map((program, idx) => (
            <tr
              key={program._id}
              className={`transition-colors duration-200 ${
                idx % 2 === 0 ? "bg-white" : "bg-gray-50"
              } hover:bg-primary/10`}
            >
              {columns.map((col) => (
                <td key={col.key} className="border-b p-3 text-sm text-gray-800">
                  {program[col.key]}
                </td>
              ))}
              <td className="border-b p-3 flex gap-3">
                {actions.map((action, actionIdx) => (
                  <button
                    key={actionIdx}
                    onClick={() => action.onClick(program)}
                    className={action.className}
                    title={action.title}
                  >
                    <action.icon size={18} />
                  </button>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

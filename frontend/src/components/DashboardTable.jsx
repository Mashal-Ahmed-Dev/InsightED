// import { Edit, Trash2 } from "lucide-react";

// export default function DashboardTable({ columns, data, actions, loading, error }) {
//   if (loading) return <p className="text-gray-500">Loading...</p>;
//   if (error) return <p className="text-red-600">Error: {error}</p>;
//   if (data.length === 0) return <p className="text-gray-500">No items found.</p>;

//   return (
//     <div className="overflow-x-auto">
//       <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden">
//         <thead className="bg-gray-50">
//           <tr>
//             {columns.map((col) => (
//               <th key={col.key} className="border-b p-3 text-left text-sm font-semibold text-gray-700">
//                 {col.label}
//               </th>
//             ))}
//             {actions && actions.length > 0 && (
//               <th className="border-b p-3 text-left text-sm font-semibold text-gray-700">Actions</th>
//             )}
//           </tr>
//         </thead>
//         <tbody>
//           {data.map((item, idx) => (
//             <tr
//               key={item.userId || item._id || idx}
//               className={`transition-colors duration-200 ${
//                 idx % 2 === 0 ? "bg-white" : "bg-gray-50"
//               } hover:bg-primary/10`}
//             >
//               {columns.map((col) => (
//                 <td key={col.key} className="border-b p-3 text-sm text-gray-800">
//                   {item[col.key]}
//                 </td>
//               ))}
//               {actions && actions.length > 0 && (
//                 <td className="border-b p-3 flex gap-3">
//                   {actions.map((action, actionIdx) => (
//                     <button
//                       key={actionIdx}
//                       onClick={() => action.onClick(item)}
//                       className={action.className}
//                       title={action.title}
//                     >
//                       <action.icon size={18} />
//                     </button>
//                   ))}
//                 </td>
//               )}
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   );
// }
import { Edit, Trash2 } from "lucide-react";

export default function DashboardTable({ columns, data, actions }) {
  if (!data || data.length === 0) {
    return <p className="p-6 text-gray-500">No records found.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-6 py-3 text-left font-semibold text-gray-600 tracking-wide"
              >
                {col.label}
              </th>
            ))}
            {actions && <th className="px-6 py-3"></th>}
          </tr>
        </thead>

        <tbody>
          {data.map((row, idx) => (
            <tr
              key={idx}
              className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50"} hover:bg-blue-50`}
            >
              {columns.map((col) => (
                <td key={col.key} className="px-6 py-4 text-gray-800">
                  {row[col.key]}
                </td>
              ))}

              {actions && (
                <td className="px-6 py-4 flex gap-3">
                  {actions.map((action, i) => (
                    <button
                      key={i}
                      onClick={() => action.onClick(row)}
                      className={`${action.className} transition`}
                      title={action.title}
                    >
                      <action.icon size={18} />
                    </button>
                  ))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

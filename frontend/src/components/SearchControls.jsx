// import { useState } from "react";

// export default function SearchControls({ onSearch, onLimitChange }) {
//   const [value, setValue] = useState("");

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     onSearch(value);
//   };

//   return (
//     <form onSubmit={handleSubmit} className="flex items-center gap-4 mb-4">
//       <input
//         type="text"
//         placeholder="Search by username or name"
//         className="border p-2 rounded w-64"
//         value={value}
//         onChange={(e) => setValue(e.target.value)}
//       />
//       <button
//         type="submit"
//         className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
//       >
//         Search
//       </button>
//       <select
//         className="border p-2 rounded"
//         onChange={(e) => onLimitChange(Number(e.target.value))}
//       >
//         <option value={5}>5 / page</option>
//         <option value={10} defaultValue>
//           10 / page
//         </option>
//         <option value={20}>20 / page</option>
//       </select>
//     </form>
//   );
// }

import { useState } from "react";
import { Search } from "lucide-react";

export default function SearchControls({ onSearch }) {
  const [value, setValue] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(value);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="relative max-w-md">

        {/* SEARCH ICON */}
        <Search
          size={18}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />

        {/* INPUT */}
        <input
          type="text"
          placeholder="Search by name, email, role or ID"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="
            w-full
            pl-10           /* ✅ KEY FIX: space for icon */
            pr-4
            py-2.5
            rounded-lg
            border border-gray-300
            text-sm text-gray-800
            placeholder-gray-400
            outline-none
            focus:outline-none
            focus:ring-2 focus:ring-blue-500
            focus:border-blue-500
            transition
          "
        />
      </div>
    </form>
  );
}

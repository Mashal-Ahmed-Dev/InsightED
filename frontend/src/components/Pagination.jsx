// export default function Pagination({
//   page,
//   totalPages,
//   limit,
//   total,
//   onPageChange,
// }) {
//   // Always render pagination bar
//   const start = total === 0 ? 0 : (page - 1) * limit + 1;
//   const end = Math.min(page * limit, total);

//   const pages = [];
//   const maxVisible = 5;

//   let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
//   let endPage = Math.min(totalPages, startPage + maxVisible - 1);

//   if (endPage - startPage < maxVisible - 1) {
//     startPage = Math.max(1, endPage - maxVisible + 1);
//   }

//   for (let i = startPage; i <= endPage; i++) {
//     pages.push(i);
//   }

//   return (
//     <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
//       {/* LEFT: RESULT INFO */}
//       <p className="text-sm text-gray-500">
//         Showing{" "}
//         <span className="font-medium text-gray-900">{start}</span>{" "}
//         to{" "}
//         <span className="font-medium text-gray-900">{end}</span>{" "}
//         of{" "}
//         <span className="font-medium text-gray-900">{total}</span>{" "}
//         results
//       </p>

//       {/* RIGHT: PAGINATION BAR */}
//       <div className="flex items-center gap-1">
//         {/* PAGE NUMBERS */}
//         {pages.map((p) => (
//           <button
//             key={p}
//             onClick={() => onPageChange(p)}
//             className={`min-w-[36px] h-9 px-3 flex items-center justify-center
//               rounded-md text-sm font-medium transition
//               ${p === page
//                 ? "bg-blue-600 text-white"
//                 : "text-gray-600 hover:bg-gray-100"
//               }`}
//           >
//             {p}
//           </button>
//         ))}

//         {/* ELLIPSIS + LAST PAGE */}
//         {endPage < totalPages && (
//           <>
//             <span className="px-2 text-gray-400">…</span>
//             <button
//               onClick={() => onPageChange(totalPages)}
//               className="min-w-[36px] h-9 px-3 flex items-center justify-center
//                          rounded-md text-sm font-medium
//                          text-gray-600 hover:bg-gray-100"
//             >
//               {totalPages}
//             </button>
//           </>
//         )}

//         {/* NEXT */}
//         <button
//           onClick={() => onPageChange(page + 1)}
//           disabled={page >= totalPages}
//           className={`px-3 py-2 text-sm font-medium rounded-md transition
//             ${page >= totalPages
//               ? "text-gray-300 cursor-not-allowed"
//               : "text-gray-600 hover:text-gray-900"
//             }`}
//         >
//           Next
//         </button>
//       </div>
//     </div>
//   );
// }
export default function Pagination({ page, totalPages, onPageChange }) {
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-gray-600">
        Page <span className="font-medium text-gray-900">{page}</span> of{" "}
        <span className="font-medium text-gray-900">{totalPages}</span>
      </span>

      <button
        disabled={!canPrev}
        onClick={() => canPrev && onPageChange(page - 1)}
        className={`px-4 py-2 rounded-md text-sm font-medium border transition
          ${canPrev
            ? "bg-white hover:bg-gray-100"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
          }`}
      >
        Previous
      </button>

      <button
        disabled={!canNext}
        onClick={() => canNext && onPageChange(page + 1)}
        className={`px-4 py-2 rounded-md text-sm font-medium border transition
          ${canNext
            ? "bg-white hover:bg-gray-100"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
          }`}
      >
        Next
      </button>
    </div>
  );
}

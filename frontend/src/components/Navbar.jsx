// // import { useDispatch, useSelector } from "react-redux";
// // import { logout } from "../features/authSlice";
// // import { LogOut, Menu } from "lucide-react";
// // import { useNavigate } from "react-router-dom";

// // export default function Navbar({ onToggle }) {
// //   const dispatch = useDispatch();
// //   const { role } = useSelector((state) => state.auth);
// //   const navigate = useNavigate();

// //   const handleLogout = () => {
// //     dispatch(logout());
// //     navigate("/"); // redirect to login page after logout
// //   };

// //   return (
// //     <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 py-3 bg-blue-600 text-white shadow-lg">
// //       {/* Left: Hamburger and Project Name */}
// //       <div className="flex items-center gap-4">
// //         <button
// //           onClick={onToggle}
// //           className="p-2 hover:bg-blue-700 rounded-md transition-colors duration-200"
// //         >
// //           <Menu size={24} />
// //         </button>
// //         <span className="text-xl font-bold">InsightEd</span>
// //       </div>

// //       {/* Right: Logout */}
// //       <button
// //         onClick={handleLogout}
// //         className="flex items-center gap-2 bg-white hover:bg-gray-100 text-blue-600 px-3 py-2 rounded-md transition-colors duration-200"
// //       >
// //         <LogOut size={18} />
// //         <span>Logout</span>
// //       </button>
// //     </header>
// //   );
// // }

// import { useDispatch, useSelector } from "react-redux";
// import { logout } from "../features/authSlice";
// import { LogOut, Menu } from "lucide-react";
// import { useNavigate } from "react-router-dom";

// export default function Navbar({ onToggle }) {
//   const dispatch = useDispatch();
//   const { role } = useSelector((state) => state.auth);
//   const navigate = useNavigate();

//   const handleLogout = () => {
//     dispatch(logout());
//     navigate("/"); // redirect to login page
//   };

//   return (
//     <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white border-b border-gray-200">
//       <div className="h-full px-6 flex items-center justify-between">
//         {/* Left: Menu + Brand */}
//         <div className="flex items-center gap-4">
//           <button
//             onClick={onToggle}
//             className="p-2 rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition"
//             aria-label="Toggle sidebar"
//           >
//             <Menu size={22} />
//           </button>

//           <span className="text-lg font-bold tracking-tight text-gray-900">
//             InsightED
//           </span>
//         </div>

//         {/* Right: Logout */}
//         <button
//           onClick={handleLogout}
//           className="p-2 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
//           aria-label="Logout"
//           title="Logout"
//         >
//           <LogOut size={20} />
//         </button>
//       </div>
//     </header>
//   );
// }

import { useDispatch } from "react-redux";
import { logout } from "../features/authSlice";
import { LogOut, Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * Navbar Template
 * - Lives ONLY inside main content
 * - Does NOT overlap sidebar
 * - Scrolls naturally with page
 */
export default function Navbar({ title, onToggle, rightActions = null }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  return (
    <header className="bg-white border-b border-gray-200">
      {/* TOP BAR */}
      <div className="px-6 h-16 flex items-center justify-between">
        {/* Left: menu + brand */}
        <div className="flex items-center gap-4">
          <button
            onClick={onToggle}
            className="p-2 rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition"
            aria-label="Toggle sidebar"
          >
            <Menu size={22} />
          </button>

          <span className="text-lg font-bold tracking-tight text-gray-900">
            InsightED
          </span>
        </div>

        {/* Right: logout */}
        <button
          onClick={handleLogout}
          className="p-2 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition"
          aria-label="Logout"
          title="Logout"
        >
          <LogOut size={20} />
        </button>
      </div>

      {/* PAGE HEADER ROW */}
      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            {/* Breadcrumb */}
            <div className="text-sm text-muted-foreground">
              / {title}
            </div>

            {/* Page title */}
            <h1 className="text-2xl font-bold text-gray-900 mt-1">
              {title}
            </h1>
          </div>

          {/* Optional right-side actions */}
          {rightActions && (
            <div className="flex items-center gap-2">
              {rightActions}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

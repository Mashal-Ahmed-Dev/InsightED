// import { useSelector } from "react-redux";
// import { ChevronDown, ChevronRight } from "lucide-react";

// export default function Sidebar({ menuItems, onSelect, selectedMenu, isOpen, expandedMenu, setExpandedMenu, setIsOpen }) {
//   const { role, username, name } = useSelector((state) => state.auth);

//   const handleExpandToggle = (key) => {
//     if (!isOpen) {
//       setIsOpen(true);
//     }
//     if (expandedMenu === key) {
//       setExpandedMenu(null);
//     } else {
//       setExpandedMenu(key);
//     }
//   };

//   return (
//     <aside
//       className={`bg-blue-600 text-white shadow-lg transition-all duration-300 border-r border-blue-500/20 flex flex-col
//         ${isOpen ? "w-64" : "w-16"}
//         md:relative
//         ${isOpen ? "md:w-64" : "md:w-16"}
//         ${isOpen ? "absolute top-16 left-0 h-full z-40 md:relative md:top-auto md:left-auto md:h-auto md:z-auto" : "hidden md:block"}`}
//     >
//       {/* User info */}
//       {isOpen && (
//         <div className="px-4 py-2 border-b border-blue-500/30">
//           <p className="font-semibold">{name || username}</p>
//           <p className="text-sm text-blue-200">{role}</p>
//         </div>
//       )}

//       {/* Menu Items */}
//       <nav className="flex-1 px-2 py-4">
//         {menuItems.map((item) => (
//           <div key={item.key}>
//             <button
//               onClick={() => {
//                 if (item.subItems) {
//                   handleExpandToggle(item.key);
//                 } else {
//                   onSelect(item.key);
//                 }
//               }}
//               className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-3 transition-colors duration-200 ${
//                 selectedMenu === item.key
//                   ? "bg-white text-blue-600 shadow-md"
//                   : "hover:bg-blue-700"
//               }`}
//             >
//               <div className="flex items-center gap-3">
//                 <item.icon size={20} />
//                 {isOpen && <span>{item.label}</span>}
//               </div>
//               {isOpen && item.subItems && (
//                 <span>
//                   {expandedMenu === item.key ? (
//                     <ChevronDown size={16} />
//                   ) : (
//                     <ChevronRight size={16} />
//                   )}
//                 </span>
//               )}
//             </button>
//             {isOpen && item.subItems && expandedMenu === item.key && (
//               <nav className="ml-6 flex flex-col">
//                 {item.subItems.map((subItem) => (
//                   <button
//                     key={subItem.key}
//                     onClick={() => onSelect(subItem.key)}
//                     className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors duration-200 ${
//                       selectedMenu === subItem.key
//                         ? "bg-white text-blue-600 shadow-md"
//                         : "hover:bg-blue-700"
//                     }`}
//                   >
//                     {isOpen && <span>{subItem.label}</span>}
//                   </button>
//                 ))}
//               </nav>
//             )}
//           </div>
//         ))}
//       </nav>
//     </aside>
//   );
// }

import { useSelector, useDispatch } from "react-redux";
import { logout } from "../features/authSlice";
import { useNavigate } from "react-router-dom";
import { LogOut, BookOpen, ChevronDown } from "lucide-react";
import { useState, useEffect } from "react";

export default function Sidebar({
  menuItems,
  onSelect,
  selectedMenu,
}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { role, username, name } = useSelector((state) => state.auth);

  // 🔹 Track expanded parent menu (ONLY for sub-tabs)
  const [expandedMenu, setExpandedMenu] = useState(null);

  // 🔹 Auto-expand parent if a sub-tab is selected
  useEffect(() => {
    menuItems.forEach((item) => {
      if (item.subItems?.some((sub) => sub.key === selectedMenu)) {
        setExpandedMenu(item.key);
      }
    });
  }, [selectedMenu, menuItems]);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  return (
    <aside
      className="
        w-64
        bg-gradient-to-b from-[#0B0B0B] via-[#0A0A0A] to-[#050505]
        text-white
        flex flex-col
        border-r border-white/10
      "
    >
      {/* Logo */}
      <div className="h-16 px-4 flex items-center gap-3 border-b border-white/10">
        <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
          {/* Custom Graduation Cap SVG from Login Page */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-6 w-6 text-white"
          >
            <path d="M12 3L2 8l10 5 9-4.5V15h2V8L12 3z" />
            <path d="M6 11.5V16c0 1.657 2.686 3 6 3s6-1.343 6-3v-4.5l-6 3-6-3z" />
          </svg>
        </div>
        <span className="text-lg font-bold tracking-tight">
          InsightED
        </span>
      </div>

      {/* MAIN MENU */}
      <div className="px-4 pt-6 pb-2">
        <div className="text-xs tracking-widest uppercase text-white/40">
          Main Menu
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const isActiveParent =
            selectedMenu === item.key ||
            item.subItems?.some((sub) => sub.key === selectedMenu);

          const isExpanded = expandedMenu === item.key;

          return (
            <div key={item.key}>
              {/* MAIN ITEM (UNCHANGED UI) */}
              <button
                onClick={() => {
                  if (item.subItems) {
                    setExpandedMenu(isExpanded ? null : item.key);
                  } else {
                    onSelect(item.key);
                    setExpandedMenu(null);
                  }
                }}
                className={`
                  w-full flex items-center justify-between
                  px-3 py-2.5 rounded-xl
                  transition
                  ${isActiveParent
                    ? "bg-white/10 ring-1 ring-white/10"
                    : "hover:bg-white/5"
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <item.icon
                    size={20}
                    className={isActiveParent ? "text-blue-400" : "text-white/70"}
                  />
                  <span
                    className={`text-sm ${isActiveParent
                      ? "text-white font-medium"
                      : "text-white/80"
                      }`}
                  >
                    {item.label}
                  </span>
                </div>

                {/* Chevron ONLY if subItems exist */}
                {item.subItems && (
                  <ChevronDown
                    size={16}
                    className={`text-white/50 transition-transform ${isExpanded ? "rotate-180" : ""
                      }`}
                  />
                )}
              </button>

              {/* SUB-TABS (NEW — but SAME VISUAL LANGUAGE) */}
              {item.subItems && isExpanded && (
                <div className="ml-6 mt-1 space-y-1">
                  {item.subItems.map((sub) => {
                    const isActiveSub = selectedMenu === sub.key;

                    return (
                      <button
                        key={sub.key}
                        onClick={() => onSelect(sub.key)}
                        className={`
                          w-full flex items-center
                          px-3 py-2 rounded-lg
                          text-sm transition
                          ${isActiveSub
                            ? "bg-white/10 ring-1 ring-white/10 text-white"
                            : "text-white/70 hover:bg-white/5"
                          }
                        `}
                      >
                        {sub.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* LOGOUT */}
      <div className="px-4 py-4 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="
            w-full flex items-center gap-3
            px-3 py-2.5 rounded-xl
            text-white/70 hover:text-white
            hover:bg-white/10 transition
          "
        >
          <LogOut size={20} />
          <span className="text-sm">Logout</span>
        </button>
      </div>
    </aside>
  );
}

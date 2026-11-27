

// import { useState } from "react";
// import { Users, BarChart, Settings, Cpu } from "lucide-react";
// import Navbar from "../../../components/Navbar";
// import Sidebar from "../../../components/Sidebar";

// import ManageAccounts from "./ManageAccounts";
// import MlModelManager from "./MlModelManager"; // NEW IMPORT

// export default function MasterAdminDashboard() {
//   const [activePage, setActivePage] = useState("manageAccounts");
//   const [isOpen, setIsOpen] = useState(false);

//   const menuItems = [
//     { key: "manageAccounts", label: "Manage Accounts", icon: Users },
//     { key: "mlModel", label: "ML Model & Training", icon: Cpu }, // NEW MENU ITEM
//     { key: "reports", label: "Reports", icon: BarChart },
//     { key: "settings", label: "Settings", icon: Settings },
//   ];

//   const renderPage = () => {
//     switch (activePage) {
//       case "manageAccounts":
//         return <ManageAccounts />;

//       case "mlModel":
//         return <MlModelManager />; // NEW PAGE RENDER

//       case "reports":
//         return <h1 className="text-xl font-bold">Reports Page</h1>;

//       case "settings":
//         return <h1 className="text-xl font-bold">Settings Page</h1>;

//       default:
//         return <h1>Welcome</h1>;
//     }
//   };

//   return (
//     <div className="h-screen bg-background">
//       <Navbar onToggle={() => setIsOpen(!isOpen)} />
//       <div className="flex pt-16 h-full">
//         <Sidebar
//           menuItems={menuItems}
//           onSelect={setActivePage}
//           selectedMenu={activePage}
//           isOpen={isOpen}
//         />
//         <main className="flex-1 overflow-auto p-4">{renderPage()}</main>
//       </div>
//     </div>
//   );
// }
import { useState } from "react";
import { Users, BarChart, Settings, Cpu } from "lucide-react";
import Sidebar from "../../../components/Sidebar";

import ManageAccounts from "./ManageAccounts";
import MlModelManager from "./MlModelManager";

export default function MasterAdminDashboard() {
  const [activePage, setActivePage] = useState("manageAccounts");
  const [isOpen, setIsOpen] = useState(true);
  const [expandedMenu, setExpandedMenu] = useState(null);

  const menuItems = [
    { key: "manageAccounts", label: "Manage Accounts", icon: Users },
    { key: "mlModel", label: "ML Model & Training", icon: Cpu },

  ];

  const renderPage = () => {
    switch (activePage) {
      case "manageAccounts":
        return <ManageAccounts />;

      case "mlModel":
        return <MlModelManager />;
      default:
        return null;
    }
  };

  return (
    <div className="h-screen flex bg-gray-50 overflow-hidden">
      <Sidebar
        menuItems={menuItems}
        onSelect={setActivePage}
        selectedMenu={activePage}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
        expandedMenu={expandedMenu}
        setExpandedMenu={setExpandedMenu}
      />

      <main className="flex-1 overflow-y-auto">{renderPage()}</main>
    </div>
  );
}

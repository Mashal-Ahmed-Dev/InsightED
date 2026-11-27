import { useState } from "react";
import { BookOpen, Users, Award, Target } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import Assessments from "./Assessments";

// Attendance Manager
import TeacherAttendanceManager from "./TeacherAttendanceManager";

// Marks Manager
import TeacherMarksManager from "./TeacherMarksManager";

// Reports
import MarksReport from "./MarksReport";
import OBEReport from "./OBEReport";

// ✅ NEW: Manage Interventions page
import ManageInterventions from "./ManageInterventions";

// Sidebar menu
const menuItems = [

  { key: "attendance", label: "Attendance Management", icon: Users },

  { key: "marksManager", label: "Add Marks", icon: Award },

  {
    key: "reports",
    label: "Reports",
    icon: Target,
    subItems: [
      { key: "marksReport", label: "Marks Report" },

      // 🔵 Existing: OBE Report Link
      { key: "obeReport", label: "OBE Report" },

      // ✅ NEW: Manage Interventions Link
      { key: "manageInterventions", label: "Manage Interventions" },
    ],
  },
];

export default function TeacherDashboard() {
  const [selectedMenu, setSelectedMenu] = useState("assessments");
  const [isOpen, setIsOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState(null);

  const renderContent = () => {
    switch (selectedMenu) {
      case "attendance":
        return <TeacherAttendanceManager />;

      case "marksManager":
        return <TeacherMarksManager />;

      case "marksReport":
        return <MarksReport />;

      // 🔵 Existing: Render OBE Report page
      case "obeReport":
        return <OBEReport />;

      // ✅ NEW: Render Manage Interventions page
      case "manageInterventions":
        return <ManageInterventions />;

      default:
        return <TeacherAttendanceManager />;
    }
  };

  return (
    <div className="h-screen bg-background">

      <div className="flex h-full">
        <Sidebar
          menuItems={menuItems}
          onSelect={setSelectedMenu}
          selectedMenu={selectedMenu}
          isOpen={isOpen}
          expandedMenu={expandedMenu}
          setExpandedMenu={setExpandedMenu}
          setIsOpen={setIsOpen}
        />

        <main className="flex-1 overflow-auto p-4 bg-muted/40">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Users, GraduationCap, BookOpen, Target } from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import Navbar from "../../../components/Navbar";
import ManageStudents from "./ManageStudents";
import ManageTeachers from "./ManageTeachers";
import ManageCourses from "./ManageCourses";
import ProgramManagement from "./ProgramManagement";
import POManagement from "./POManagement";
import GAManagement from "./GAManagement";
import CLOManagement from "./CLOManagement";
import AssignCourses from "./AssignCourses";
import ManageEnrollments from "./ManageEnrollments";
import AssessmentCloMappingPage from "./AssessmentCloMappingPage"; // 🔹 NEW
import GAReport from "./GAReport";
import POReport from "./POReport";

const menuItems = [
  { key: "manageStudents", label: "Manage Students", icon: Users },
  { key: "manageTeachers", label: "Manage Teachers", icon: GraduationCap },
  {
    key: "manage",
    label: "Curriculum Management",
    icon: BookOpen,
    subItems: [
      { key: "manageCourses", label: "Manage Courses" },
      { key: "assignCourses", label: "Assign Courses" },
      { key: "manageEnrollments", label: "Enroll Students" },
    ],
  },
  {
    key: "obeManagement",
    label: "OBE Management",
    icon: Target,
    subItems: [
      { key: "cloManagement", label: "CLO Management" },
      { key: "gaManagement", label: "GA Management" },
      { key: "poManagement", label: "PO Management" },
      { key: "curriculumManagement", label: "Program Management" },
      // 🔹 New menu entry
      { key: "assessmentCloMapping", label: "Assessment–CLO Mapping" },
      { key: "gaReport", label: "GA Report" },
      { key: "poReport", label: "PO Report" },
    ],
  },
];

export default function AdminDashboard() {
  const [selectedMenu, setSelectedMenu] = useState("manageStudents");
  const [isOpen, setIsOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState(null);

  const renderContent = () => {
    switch (selectedMenu) {
      case "manageStudents":
        return <ManageStudents />;
      case "manageTeachers":
        return <ManageTeachers />;
      case "manageCourses":
        return <ManageCourses />;
      case "assignCourses":
        return <AssignCourses />;
      case "manageEnrollments":
        return <ManageEnrollments />;
      case "cloManagement":
        return <CLOManagement />;
      case "gaManagement":
        return <GAManagement />;
      case "poManagement":
        return <POManagement />;
      case "curriculumManagement":
        return <ProgramManagement />;
      case "assessmentCloMapping":
        return <AssessmentCloMappingPage />;
      case "gaReport":
        return <GAReport />;
      case "poReport":
        return <POReport />;
      default:
        return <div>Select a menu item</div>;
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
        <main className="flex-1 overflow-auto p-4">{renderContent()}</main>
      </div>
    </div>
  );
}

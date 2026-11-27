import { useState } from "react";
import axios from "axios";
import { Trash2 } from "lucide-react";
import ConfirmDeleteModal from "./ConfirmDeleteModal";

export default function AssessmentTile({
  assessment,
  courseId,
  refresh,
  onOpen,
}) {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDeleteClick = (e) => {
    e.stopPropagation(); // prevent opening modal on delete
    setShowConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await axios.delete(
        `/api/teachers/courses/${courseId}/assessments/${assessment._id}`
      );
      setShowConfirm(false);
      refresh();
    } catch (err) {
      console.error("Failed to delete assessment", err);
      alert("Failed to delete assessment.");
    }
  };

  return (
    <>
      <div
        className="p-4 bg-white shadow rounded border relative cursor-pointer hover:shadow-md transition"
        onClick={onOpen}
      >
        <h3 className="text-lg font-semibold">{assessment.assessmentName}</h3>

        <p className="text-sm text-gray-500">
          Total Marks: {assessment.totalMarks}
        </p>

        <button
          onClick={handleDeleteClick}
          className="absolute top-3 right-3 text-red-600 hover:text-red-800"
        >
          <Trash2 size={18} />
        </button>
      </div>

      {showConfirm && (
        <ConfirmDeleteModal
          itemName={`ALL marks for assessment "${assessment.assessmentName}"`}
          onCancel={() => setShowConfirm(false)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}

import { useState } from "react";
import axios from "axios";

export default function AddUpdateAssessmentModal({
  courseId,
  onClose,
  onRefresh,
}) {
  const [assessmentName, setAssessmentName] = useState("");
  const [totalMarks, setTotalMarks] = useState("");

  const saveAssessment = async () => {
    if (!assessmentName || !totalMarks) {
      alert("Enter assessment name and total marks.");
      return;
    }

    try {
      await axios.post(`/api/teachers/courses/${courseId}/assessments`, {
        assessmentName,
        totalMarks: Number(totalMarks),
      });

      onRefresh();
      onClose();
    } catch (err) {
      console.error(err);
      alert("Failed to save assessment.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h2 className="text-xl font-bold mb-4">Add / Update Assessment</h2>

        <label className="text-sm font-medium">Assessment Name</label>
        <input
          className="w-full border p-2 rounded mb-3"
          value={assessmentName}
          onChange={(e) => setAssessmentName(e.target.value)}
        />

        <label className="text-sm font-medium">Total Marks</label>
        <input
          type="number"
          className="w-full border p-2 rounded mb-3"
          value={totalMarks}
          onChange={(e) => setTotalMarks(e.target.value)}
        />

        <div className="flex justify-end gap-2 mt-4">
          <button className="px-4 py-2" onClick={onClose}>
            Cancel
          </button>
          <button
            className="bg-green-600 text-white px-4 py-2 rounded"
            onClick={saveAssessment}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

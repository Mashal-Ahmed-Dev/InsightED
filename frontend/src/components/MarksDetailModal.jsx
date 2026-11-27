import { useEffect, useState } from "react";
import axios from "axios";

export default function MarksDetailModal({ courseId, assessment, onClose }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMarks = async () => {
      if (!courseId || !assessment) return;

      setLoading(true);
      setError("");
      setRows([]);

      try {
        const res = await axios.get(`/api/courses/${courseId}/students`, {
          params: { assessmentName: assessment.assessmentName },
        });

        setRows(res.data.data || []);
      } catch (err) {
        console.error("Failed to load marks for assessment", err);
        setError("Failed to load marks for this assessment.");
      } finally {
        setLoading(false);
      }
    };

    loadMarks();
  }, [courseId, assessment]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
          <div>
            <h2 className="text-xl font-semibold">
              {assessment.assessmentName}
            </h2>
            <p className="text-sm text-gray-600">
              Total Marks {assessment.totalMarks}
            </p>
          </div>

          {/* Beautiful Single Close Button */}
          <button
            className="text-gray-400 hover:text-gray-700 text-3xl font-bold leading-none"
            onClick={onClose}
            style={{ marginTop: "-6px" }}
          >
            ×
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading && <p>Loading marks...</p>}
          {error && <p className="text-red-600 mb-2">{error}</p>}

          {!loading && !error && (
            <div className="overflow-x-auto border rounded bg-white">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-100 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-2 text-left">Registration #</th>
                    <th className="px-4 py-2 text-left">Name</th>
                    <th className="px-4 py-2 text-left">Marks</th>
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row) => (
                    <tr key={row.studentId || row._id}>
                      <td className="px-4 py-2 border-t">
                        {row.registrationNumber ||
                          row.userId ||
                          "—"}
                      </td>
                      <td className="px-4 py-2 border-t">
                        {row.name || row.fullName || "—"}
                      </td>
                      <td className="px-4 py-2 border-t">
                        {row.mark === "" || row.mark == null
                          ? "—"
                          : row.mark}
                      </td>
                    </tr>
                  ))}

                  {rows.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-4 text-center text-gray-500"
                      >
                        No marks found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

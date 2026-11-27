import { useState, useEffect } from "react";
import Modal from "./Modal";
import ProgramForm from "./ProgramForm";
import { updateProgram, fetchPrograms } from "../api/programsApi";

export default function UpdateProgramModal({ isOpen, onClose, programId, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    if (!isOpen || !programId) {
      setInitialData(null);
      return;
    }

    const loadProgram = async () => {
      setLoading(true);
      setError("");
      try {
        // Fetch all programs and find the one with programId
        const res = await fetchPrograms();
        const program = res.data.find((p) => p._id === programId);
        if (program) {
          setInitialData(program);
        } else {
          setError("Program not found");
        }
      } catch (err) {
        setError("Failed to load program data");
      } finally {
        setLoading(false);
      }
    };

    loadProgram();
  }, [isOpen, programId]);

  const handleSubmit = async (form) => {
    try {
      setLoading(true);
      setError("");
      await updateProgram(programId, form);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update program");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Update Program">
      {error && <p className="text-red-600 mb-2">{error}</p>}
      {initialData ? (
        <ProgramForm
          initialData={initialData}
          onSubmit={handleSubmit}
          loading={loading}
          onCancel={onClose}
          isUpdate={true}
        />
      ) : (
        <p>Loading program data...</p>
      )}
    </Modal>
  );
}

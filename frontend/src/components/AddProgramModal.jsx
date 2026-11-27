import { useState } from "react";
import Modal from "./Modal";
import ProgramForm from "./ProgramForm";
import { createProgram } from "../api/programsApi";

export default function AddProgramModal({ isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (form) => {
    try {
      setLoading(true);
      setError("");
      await createProgram(form);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create program");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Add New Program">
      {error && <p className="text-red-600 mb-2">{error}</p>}
      <ProgramForm onSubmit={handleSubmit} loading={loading} onCancel={onClose} />
    </Modal>
  );
}

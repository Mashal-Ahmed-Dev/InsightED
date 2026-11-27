import { useState } from "react";
import Modal from "./Modal";
import AccountForm from "./AccountForm";
import { createUser } from "../api/usersApi";

export default function CreateAccountModal({ isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (form) => {
    try {
      setLoading(true);
      setError("");
      await createUser(form);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Account">
      {error && <p className="text-red-600 mb-2">{error}</p>}
      <AccountForm onSubmit={handleSubmit} loading={loading} onCancel={onClose} isUpdate={false} />
    </Modal>
  );
}

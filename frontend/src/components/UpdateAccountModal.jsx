import { useState, useEffect } from "react";
import Modal from "./Modal";
import AccountForm from "./AccountForm";
import { fetchUserById, updateUser } from "../api/usersApi";

export default function UpdateAccountModal({ isOpen, onClose, userId, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    if (isOpen && userId) {
      (async () => {
        try {
          const data = await fetchUserById(userId);
          setInitialData(data);
        } catch {
          setError("Failed to load user");
        }
      })();
    }
  }, [isOpen, userId]);

  const handleSubmit = async (form) => {
    try {
      setLoading(true);
      setError("");
      await updateUser(userId, form);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Update Account">
      {error && <p className="text-red-600 mb-2">{error}</p>}
      {initialData ? (
        <AccountForm initialData={initialData} onSubmit={handleSubmit} loading={loading} onCancel={onClose} isUpdate={true} />
      ) : (
        <p>Loading...</p>
      )}
    </Modal>
  );
}

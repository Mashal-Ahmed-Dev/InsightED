import React from "react";
import Modal from "./Modal";

export default function ConfirmDeleteModal({ item, itemName, onCancel, onConfirm }) {
  return (
    <Modal isOpen={true} onClose={onCancel} title="Confirm Delete">
      <p className="mb-4 text-sm text-gray-600">
        Are you sure you want to delete{" "}
        <span className="font-medium">{itemName}</span>? This action
        cannot be undone.
      </p>
      <div className="flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="px-3 py-1 rounded border border-gray-300 text-sm"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="px-3 py-1 rounded bg-red-600 text-white text-sm hover:bg-red-700"
        >
          Delete
        </button>
      </div>
    </Modal>
  );
}

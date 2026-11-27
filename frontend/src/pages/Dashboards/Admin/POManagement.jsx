import React, { useState, useEffect } from "react";
import { fetchDepartments } from "../../../api/programsApi";
import {
  fetchProgramObjectives,
  createProgramObjective,
  updateProgramObjective,
  deleteProgramObjective,
} from "../../../api/programObjectivesApi";
import Modal from "../../../components/Modal";
import DashboardTable from "../../../components/DashboardTable";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import { Edit, Trash2, Plus, Target } from "lucide-react";

export default function POManagement() {
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [programObjectives, setProgramObjectives] = useState([]);
  const [poId, setPoId] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editPo, setEditPo] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await fetchDepartments();
        setDepartments(data.data);
      } catch {
        setError("Failed to load departments");
      }
    };
    loadDepartments();
  }, []);

  useEffect(() => {
    if (!selectedDepartment) {
      setProgramObjectives([]);
      return;
    }
    const loadObjectives = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchProgramObjectives(selectedDepartment);
        const poWithSr = data.data.map((po, index) => ({
          ...po,
          sr: index + 1,
        }));
        setProgramObjectives(poWithSr);
      } catch {
        setError("Failed to load program objectives");
      } finally {
        setLoading(false);
      }
    };
    loadObjectives();
  }, [selectedDepartment]);

  const clearFields = () => {
    setPoId("");
    setDescription("");
    setError("");
  };

  const handleAdd = async () => {
    setError("");
    if (!poId.match(/^PO-\d{2}$/))
      return setError("Program Objective ID must be in format PO-XX");
    if (!description.trim()) return setError("Description is required");
    if (!selectedDepartment) return setError("Please select a department");
    if (programObjectives.some((po) => po.poId === poId))
      return setError("Duplicate Program Objective ID");

    try {
      await createProgramObjective({
        poId,
        department: selectedDepartment, // <-- corrected here
        description,
      });
      clearFields();
      const data = await fetchProgramObjectives(selectedDepartment);
      const poWithSr = data.data.map((po, index) => ({
        ...po,
        sr: index + 1,
      }));
      setProgramObjectives(poWithSr);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to add program objective");
    }
  };

  const handleEditClick = (po) => {
    setEditPo(po);
    setEditModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProgramObjective(deleteTarget.poId);
      setDeleteTarget(null);
      const data = await fetchProgramObjectives(selectedDepartment);
      const poWithSr = data.data.map((po, index) => ({
        ...po,
        sr: index + 1,
      }));
      setProgramObjectives(poWithSr);
    } catch (err) {
      setDeleteTarget(null); // Close modal to show error
      setError(err.response?.data?.error || "Failed to delete program objective");
    }
  };

  const columns = [
    { key: "sr", label: "Sr." },
    { key: "poId", label: "Program Objective ID" },
    { key: "description", label: "Description" },
  ];

  const actions = [
    {
      icon: Edit,
      onClick: handleEditClick,
      title: "Edit",
      className: "text-primary hover:text-primary-dark p-1",
    },
    {
      icon: Trash2,
      onClick: (po) => setDeleteTarget(po),
      title: "Delete",
      className: "text-red-500 hover:text-red-700 p-1",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="flex items-center mb-6">
            <Target className="h-8 w-8 text-indigo-600 mr-3" />
            <h2 className="text-3xl font-bold text-gray-900">Program Objective Management</h2>
          </div>



          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Department
            </label>
            <select
              className="block w-full max-w-md px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                clearFields();
              }}
            >
              <option value="">-- Select a department --</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {!selectedDepartment && error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {selectedDepartment && (
            <>
              <div className="bg-gray-50 rounded-xl p-6 mb-8">
                <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <Plus className="h-5 w-5 text-indigo-600 mr-2" />
                  Add New Program Objective
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Program Objective ID
                    </label>
                    <input
                      type="text"
                      className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      placeholder="PO-00"
                      value={poId}
                      onChange={(e) => {
                        setPoId(e.target.value.toUpperCase());
                        if (error) setError("");
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <input
                      type="text"
                      className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        if (error) setError("");
                      }}
                    />
                  </div>
                </div>
                <div className="mt-6">
                  <button
                    className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                    onClick={handleAdd}
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Add Program Objective
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                  {error}
                </div>
              )}

              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Program Objectives</h3>
                </div>
                <DashboardTable
                  columns={columns}
                  data={programObjectives}
                  actions={actions}
                  loading={loading}
                />
              </div>
            </>
          )}
        </div>

        {editModalOpen && (
          <EditProgramObjectiveModal
            po={editPo}
            onClose={() => setEditModalOpen(false)}
            onUpdate={async (updatedPo) => {
              try {
                await updateProgramObjective(editPo.poId, updatedPo);
                setEditModalOpen(false);
                const data = await fetchProgramObjectives(selectedDepartment);
                const poWithSr = data.data.map((po, index) => ({
                  ...po,
                  sr: index + 1,
                }));
                setProgramObjectives(poWithSr);
              } catch (err) {
                console.error(err);
              }
            }}
          />
        )}

        {deleteTarget && (
          <ConfirmDeleteModal
            item={deleteTarget}
            itemName={deleteTarget.poId}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleDeleteConfirm}
          />
        )}
      </div>
    </div>
  );
}

function EditProgramObjectiveModal({ po, onClose, onUpdate }) {
  const [poId, setPoId] = useState(po.poId);
  const [description, setDescription] = useState(po.description);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (!poId.match(/^PO-\d{2}$/)) return setError("Program Objective ID must be in format PO-XX");
    if (!description.trim()) return setError("Description is required");

    try {
      await onUpdate({ newPoId: poId, description });
      setError("");
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update program objective");
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Edit Program Objective">
      <div className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Program Objective ID</label>
          <input
            type="text"
            className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            placeholder="PO-00"
            value={poId}
            onChange={(e) => {
              setPoId(e.target.value.toUpperCase());
              if (error) setError("");
            }}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <input
            type="text"
            className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError("");
            }}
          />
        </div>

        <div className="flex justify-end space-x-3">
          <button
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="px-4 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            onClick={handleSubmit}
          >
            Update
          </button>
        </div>
      </div>
    </Modal>
  );
}

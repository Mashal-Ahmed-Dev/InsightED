import React, { useState, useEffect } from "react";
import {
  fetchDepartments,
  fetchProgramObjectives,
} from "../../../api/programObjectivesApi";
import {
  fetchGraduateAttributes,
  createGraduateAttribute,
  updateGraduateAttribute,
  deleteGraduateAttribute,
} from "../../../api/graduateAttributesApi";
import Modal from "../../../components/Modal";
import DashboardTable from "../../../components/DashboardTable";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import { Edit, Trash2, Plus, BookOpen } from "lucide-react";

export default function GAManagement() {
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [programObjectives, setProgramObjectives] = useState([]);
  const [graduateAttributes, setGraduateAttributes] = useState([]);
  const [gaId, setGaId] = useState("");
  const [graduateAttribute, setGraduateAttribute] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPOs, setSelectedPOs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editGA, setEditGA] = useState(null);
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
      setGraduateAttributes([]);
      return;
    }
    const loadData = async () => {
      setLoading(true);
      setError("");
      try {
        const [poData, gaData] = await Promise.all([
          fetchProgramObjectives(selectedDepartment),
          fetchGraduateAttributes(selectedDepartment),
        ]);
        setProgramObjectives(poData.data);
        const sortedGA = gaData.data.sort((a, b) => a.gaId - b.gaId);
        const gaWithSr = sortedGA.map((ga, index) => ({
          ...ga,
          mappedPOsDisplay: ga.mappedPOs.map(po => po.poId).join(', '),
        }));
        setGraduateAttributes(gaWithSr);
      } catch {
        setError("Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [selectedDepartment]);

  const clearFields = () => {
    setGaId("");
    setGraduateAttribute("");
    setDescription("");
    setSelectedPOs([]);
    setError("");
  };

  const handleAdd = async () => {
    setError("");
    if (!selectedDepartment) return setError("Please select a department");
    if (!gaId || isNaN(gaId)) return setError("GA ID is required and must be a number");
    if (!graduateAttribute.trim()) return setError("Graduate Attribute name is required");
    if (!description.trim()) return setError("Description is required");
    if (selectedPOs.length === 0) return setError("At least one Program Objective must be selected");

    try {
      await createGraduateAttribute({
        department: selectedDepartment,
        gaId: Number(gaId),
        graduateAttribute: graduateAttribute.trim(),
        description: description.trim(),
        mappedPOs: selectedPOs,
      });
      clearFields();
      const data = await fetchGraduateAttributes(selectedDepartment);
      const sortedGA = data.data.sort((a, b) => a.gaId - b.gaId);
      const gaWithSr = sortedGA.map((ga, index) => ({
        ...ga,
        mappedPOsDisplay: ga.mappedPOs.map(po => po.poId).join(', '),
      }));
      setGraduateAttributes(gaWithSr);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to add Graduate Attribute");
    }
  };

  const handleEditClick = (ga) => {
    setEditGA(ga);
    setEditModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteGraduateAttribute(deleteTarget._id);
      setDeleteTarget(null);
      const data = await fetchGraduateAttributes(selectedDepartment);
      const sortedGA = data.data.sort((a, b) => a.gaId - b.gaId);
      const gaWithSr = sortedGA.map((ga, index) => ({
        ...ga,
        mappedPOsDisplay: ga.mappedPOs.map(po => po.poId).join(', '),
      }));
      setGraduateAttributes(gaWithSr);
    } catch (err) {
      setDeleteTarget(null); // Close modal to show error
      setError(err.response?.data?.error || "Failed to delete Graduate Attribute");
    }
  };

  // New handler for updating GA ID in edit modal
  const handleEditGAIdChange = (value) => {
    if (/^\d*$/.test(value)) { // allow only digits
      setEditGA(prev => ({ ...prev, gaId: value }));
    }
  };

  const handlePOChange = (poId) => {
    setSelectedPOs(prev =>
      prev.includes(poId)
        ? prev.filter(id => id !== poId)
        : [...prev, poId]
    );
  };

  const columns = [
    { key: "gaId", label: "GA ID" },
    { key: "graduateAttribute", label: "Graduate Attribute" },
    { key: "description", label: "Description" },
    { key: "mappedPOsDisplay", label: "Mapped Program Objectives" },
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
      onClick: (ga) => setDeleteTarget(ga),
      title: "Delete",
      className: "text-red-500 hover:text-red-700 p-1",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="flex items-center mb-6">
            <BookOpen className="h-8 w-8 text-indigo-600 mr-3" />
            <h2 className="text-3xl font-bold text-gray-900">Graduate Attribute Management</h2>
          </div>



          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Department</label>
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
                  Add New Graduate Attribute
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">GA ID</label>
                    <input
                      type="text"
                      className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      value={gaId}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (/^\d*$/.test(value)) {
                          setGaId(value);
                          if (error) setError("");
                        }
                      }}
                      placeholder="Enter GA ID (number)"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Graduate Attribute</label>
                    <input
                      type="text"
                      className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      value={graduateAttribute}
                      onChange={(e) => {
                        setGraduateAttribute(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="Enter graduate attribute name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                      className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                      rows={3}
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="Enter description"
                    />
                  </div>
                </div>
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mapping to Program Objectives</label>
                  <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-4 bg-white">
                    {programObjectives.map((po) => (
                      <label key={po._id} className="flex items-start space-x-3 py-2 hover:bg-gray-50 rounded cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                          checked={selectedPOs.includes(po._id)}
                          onChange={() => handlePOChange(po._id)}
                        />
                        <div>
                          <span className="font-medium text-gray-900">{po.poId}</span>
                          <span className="text-gray-600"> - {po.description}</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="mt-6">
                  <button
                    className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                    onClick={handleAdd}
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Add Graduate Attribute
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
                  <h3 className="text-lg font-medium text-gray-900">Graduate Attributes</h3>
                </div>
                <DashboardTable columns={columns} data={graduateAttributes} actions={actions} loading={loading} />
              </div>
            </>
          )}
        </div>

        {editModalOpen && (
          <EditGAModal
            ga={editGA}
            programObjectives={programObjectives}
            onClose={() => setEditModalOpen(false)}
            onUpdate={async (updatedGA) => {
              try {
                await updateGraduateAttribute(editGA._id, updatedGA);
                setEditModalOpen(false);
                const data = await fetchGraduateAttributes(selectedDepartment);
                const sortedGA = data.data.sort((a, b) => a.gaId - b.gaId);
                const gaWithSr = sortedGA.map((ga, index) => ({
                  ...ga,
                  mappedPOsDisplay: ga.mappedPOs.map(po => po.poId).join(', '),
                }));
                setGraduateAttributes(gaWithSr);
              } catch (err) {
                console.error(err);
              }
            }}
          />
        )}

        {deleteTarget && (
          <ConfirmDeleteModal
            item={deleteTarget}
            itemName={deleteTarget.graduateAttribute}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleDeleteConfirm}
          />
        )}
      </div>
    </div>
  );
}

function EditGAModal({ ga, programObjectives, onClose, onUpdate }) {
  const [gaId, setGaId] = useState(ga.gaId);
  const [graduateAttribute, setGraduateAttribute] = useState(ga.graduateAttribute);
  const [description, setDescription] = useState(ga.description);
  const [selectedPOs, setSelectedPOs] = useState(ga.mappedPOs.map(po => po._id));
  const [error, setError] = useState("");

  const handlePOChange = (poId) => {
    setSelectedPOs(prev =>
      prev.includes(poId)
        ? prev.filter(id => id !== poId)
        : [...prev, poId]
    );
  };

  const handleSubmit = async () => {
    setError("");
    if (!gaId || isNaN(gaId)) return setError("GA ID is required and must be a number");
    if (!graduateAttribute.trim()) return setError("Graduate Attribute name is required");
    if (!description.trim()) return setError("Description is required");
    if (selectedPOs.length === 0) return setError("At least one Program Objective must be selected");

    try {
      await onUpdate({
        gaId: Number(gaId),
        graduateAttribute: graduateAttribute.trim(),
        description: description.trim(),
        mappedPOs: selectedPOs,
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update Graduate Attribute");
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Edit Graduate Attribute">
      <div className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">GA ID</label>
            <input
              type="text"
              className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
              value={gaId}
              onChange={(e) => {
                const value = e.target.value;
                if (/^\d*$/.test(value)) {
                  setGaId(value);
                  if (error) setError("");
                }
              }}
              placeholder="Enter GA ID (number)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Graduate Attribute</label>
            <input
              type="text"
              className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
              value={graduateAttribute}
              onChange={(e) => {
                setGraduateAttribute(e.target.value);
                if (error) setError("");
              }}
              placeholder="Enter graduate attribute name"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
          <textarea
            className="block w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            rows={3}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError("");
            }}
            placeholder="Enter description"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Mapping to Program Objectives</label>
          <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-4 bg-white">
            {programObjectives.map((po) => (
              <label key={po._id} className="flex items-start space-x-3 py-2 hover:bg-gray-50 rounded cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                  checked={selectedPOs.includes(po._id)}
                  onChange={() => handlePOChange(po._id)}
                />
                <div>
                  <span className="font-medium text-gray-900">{po.poId}</span>
                  <span className="text-gray-600"> - {po.description}</span>
                </div>
              </label>
            ))}
          </div>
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

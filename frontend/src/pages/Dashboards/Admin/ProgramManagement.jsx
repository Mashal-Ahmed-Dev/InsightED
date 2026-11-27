import React, { useState, useEffect, useMemo, useCallback } from "react";
import { fetchPrograms, deleteProgram } from "../../../api/programsApi";
import DashboardTable from "../../../components/DashboardTable";
import AddProgramModal from "../../../components/AddProgramModal";
import UpdateProgramModal from "../../../components/UpdateProgramModal";
import ConfirmDeleteModal from "../../../components/ConfirmDeleteModal";
import { Edit, Trash2, Plus, BookOpen } from "lucide-react";

export default function ProgramManagement() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [updateProgramId, setUpdateProgramId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadPrograms = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (search.trim()) {
        params.search = search.trim();
      }
      const data = await fetchPrograms(params);
      setPrograms(data.data);
    } catch (err) {
      setError("Failed to load programs.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  // Real-time search filtering (client-side)
  const filteredPrograms = useMemo(() => {
    if (!search.trim()) return programs;
    const lowerSearch = search.toLowerCase();
    return programs.filter(
      (p) =>
        p.programId.toLowerCase().includes(lowerSearch) ||
        p.programName.toLowerCase().includes(lowerSearch) ||
        p.department.toLowerCase().includes(lowerSearch)
    );
  }, [programs, search]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProgram(deleteTarget._id);
      setDeleteTarget(null);
      loadPrograms();
    } catch (err) {
      setError("Failed to delete program.");
    }
  };

  const handleAddSuccess = () => {
    setAddModalOpen(false);
    loadPrograms();
  };

  const handleUpdateSuccess = () => {
    setUpdateModalOpen(false);
    setUpdateProgramId(null);
    loadPrograms();
  };

  const columns = [
    { key: "programId", label: "Program ID" },
    { key: "programName", label: "Program Name" },
    { key: "department", label: "Department" },
    { key: "level", label: "Level" },
    { key: "status", label: "Status" },
    { key: "startingYear", label: "Starting Year" },
    { key: "semester", label: "Semester" },
  ];

  const actions = [
    {
      icon: Edit,
      onClick: (program) => {
        setUpdateProgramId(program._id);
        setUpdateModalOpen(true);
      },
      title: "Edit",
      className: "text-primary hover:text-primary-dark p-1",
    },
    {
      icon: Trash2,
      onClick: (program) => setDeleteTarget(program),
      title: "Delete",
      className: "text-red-500 hover:text-red-700 p-1",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <BookOpen className="h-8 w-8 text-indigo-600 mr-3" />
              <h2 className="text-3xl font-bold text-gray-900">Program Management</h2>
            </div>
            <button
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-lg shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            >
              <Plus className="h-5 w-5 mr-2" />
              Create New Program
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-2">Search Programs</label>
            <input
              type="text"
              placeholder="Search by Program ID, Name or Department"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full max-w-md px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Programs</h3>
            </div>
            <DashboardTable
              columns={columns}
              data={filteredPrograms}
              actions={actions}
              loading={loading}
              error={error}
            />
          </div>
        </div>

        {addModalOpen && (
          <AddProgramModal
            isOpen={addModalOpen}
            onClose={() => setAddModalOpen(false)}
            onSuccess={handleAddSuccess}
          />
        )}

        {updateModalOpen && updateProgramId && (
          <UpdateProgramModal
            isOpen={updateModalOpen}
            onClose={() => {
              setUpdateModalOpen(false);
              setUpdateProgramId(null);
            }}
            programId={updateProgramId}
            onSuccess={handleUpdateSuccess}
          />
        )}

        {deleteTarget && (
          <ConfirmDeleteModal
            item={deleteTarget}
            itemName={deleteTarget.programName}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={handleDeleteConfirm}
          />
        )}
      </div>
    </div>
  );
}

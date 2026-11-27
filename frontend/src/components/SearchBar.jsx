import { useState } from "react";

export default function SearchBar({ onSearch }) {
  const [searchTerm, setSearchTerm] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(searchTerm.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-4 mb-4">
      <input
        type="text"
        placeholder="Search by name, reg number, username, department..."
        className="border p-2 rounded w-full max-w-md"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <button
        type="submit"
        className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
      >
        Search
      </button>
    </form>
  );
}

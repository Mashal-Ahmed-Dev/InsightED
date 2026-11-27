export default function AssessmentSearchBar({ value, onChange }) {
  return (
    <input
      type="text"
      placeholder="Search assessments..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full md:w-64 p-2 border rounded"
    />
  );
}

import { useState, useEffect } from "react";
import axios from "axios";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from "recharts";
import { Info, BarChart3, List, Award } from "lucide-react";

export default function GAReport() {
    const [departments, setDepartments] = useState([]);
    const [selectedDept, setSelectedDept] = useState("");
    const [reportData, setReportData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchDepartments();
    }, []);

    const fetchDepartments = async () => {
        try {
            const res = await axios.get("/api/graduate-attributes/departments");
            setDepartments(res.data.data || []);
        } catch (err) {
            console.error("Failed to fetch departments", err);
        }
    };

    const fetchReport = async (dept) => {
        if (!dept) return;
        setLoading(true);
        setError("");
        try {
            const res = await axios.get(`/api/graduate-attributes/report?department=${dept}`);
            setReportData(res.data.data || []);
        } catch (err) {
            console.error("Failed to fetch GA report", err);
            setError("Failed to generate report. Please ensure data is available.");
        } finally {
            setLoading(false);
        }
    };

    const handleDeptChange = (e) => {
        const dept = e.target.value;
        setSelectedDept(dept);
        fetchReport(dept);
    };

    const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

    return (
        <div className="p-6 space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
                        <Award className="text-blue-600" /> Graduate Attribute (GA) Report
                    </h1>
                    <p className="text-gray-500 mt-1">
                        Analyzing student performance across Graduate Attributes at the departmental level.
                    </p>
                </div>

                <div className="w-full md:w-72">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Select Department
                    </label>
                    <select
                        value={selectedDept}
                        onChange={handleDeptChange}
                        className="w-full p-2.5 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all cursor-pointer"
                    >
                        <option value="">Choose a department...</option>
                        {departments.map((dept) => (
                            <option key={dept} value={dept}>
                                {dept}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {!selectedDept && (
                <div className="bg-blue-50 border-l-4 border-blue-400 p-8 rounded-lg text-center">
                    <Info className="mx-auto text-blue-500 mb-2" size={32} />
                    <h3 className="text-lg font-semibold text-blue-800">No Department Selected</h3>
                    <p className="text-blue-600">Please select a department from the dropdown above to view the GA attainment report.</p>
                </div>
            )}

            {loading && (
                <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                    <p className="text-gray-500 font-medium">Calculating GA Performance Metrics...</p>
                </div>
            )}

            {error && (
                <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded text-red-700">
                    {error}
                </div>
            )}

            {!loading && !error && selectedDept && reportData.length > 0 && (
                <div className="flex flex-col gap-8">
                    {/* Chart Section */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-2 mb-6">
                            <BarChart3 className="text-blue-500" size={20} />
                            <h2 className="text-xl font-semibold text-gray-800">Visual Summary</h2>
                        </div>
                        <div className="h-[400px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={reportData.map(r => ({ ...r, gaLabel: `GA-${r.gaId}` }))}
                                    margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                    <XAxis
                                        dataKey="gaLabel"
                                        tick={{ fill: '#6b7280', fontSize: 12 }}
                                        interval={0}
                                    />
                                    <YAxis
                                        domain={[0, 100]}
                                        tick={{ fill: '#6b7280', fontSize: 12 }}
                                    />
                                    <Tooltip
                                        cursor={{ fill: '#f9fafb' }}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="score" name="Attainment Score" radius={[4, 4, 0, 0]}>
                                        {reportData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Table Section */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
                        <div className="flex items-center gap-2 mb-6">
                            <List className="text-blue-500" size={20} />
                            <h2 className="text-xl font-semibold text-gray-800">Detailed Metrics</h2>
                        </div>
                        <div className="overflow-x-auto rounded-lg border border-gray-100">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">GA ID</th>
                                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Attribute Name</th>
                                        <th className="px-6 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">CLOs Mapped</th>
                                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Score (%)</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {reportData.map((row, idx) => (
                                        <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">GA-{row.gaId}</td>
                                            <td className="px-6 py-4 text-sm text-gray-600">{row.graduateAttribute}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-center text-gray-500">{row.cloCount}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${row.score >= 70 ? "bg-green-100 text-green-700" :
                                                    row.score >= 50 ? "bg-yellow-100 text-yellow-700" :
                                                        "bg-red-100 text-red-700"
                                                    }`}>
                                                    {row.score}%
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-100">
                            <h4 className="text-sm font-semibold text-gray-700 mb-2 underline">Calculation Policy</h4>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                GA scores are derived by aggregating all student marks across all CLOs mapped to that specific attribute within the selected department.
                                Average = ∑(Student CLO Marks) / Total Mapped Assessment Items.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {!loading && selectedDept && reportData.length === 0 && (
                <div className="bg-white p-12 rounded-xl shadow-sm border border-gray-100 text-center">
                    <p className="text-gray-400 italic">No Graduate Attribute data found for this department.</p>
                </div>
            )}
        </div>
    );
}

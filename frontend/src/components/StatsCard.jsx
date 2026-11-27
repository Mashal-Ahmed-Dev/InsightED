export default function StatsCard({ label, value, icon: Icon, iconBg }) {
    return (
        <div
            className="bg-white rounded-xl border border-gray-200 p-5
                 flex items-center justify-between
                 transition-all duration-300
                 hover:-translate-y-1 hover:shadow-lg"
        >
            <div>
                <p className="text-sm text-gray-500 font-medium">{label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
            </div>

            <div className={`p-3 rounded-lg ${iconBg}`}>
                <Icon className="w-5 h-5 text-white" />
            </div>
        </div>
    );
}

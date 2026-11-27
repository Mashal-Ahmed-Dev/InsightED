// StudentCourseReport.jsx
import {
  Page,
  Text,
  View,
  Document,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 35,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#262626",
  },
  universityHeader: {
    marginBottom: 20,
    textAlign: "center",
  },
  universityName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1e3a8a",
    textTransform: "uppercase",
  },
  reportTitle: {
    fontSize: 14,
    marginTop: 5,
    fontWeight: "medium",
    color: "#374151",
  },
  studentProfile: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    padding: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 20,
  },
  profileItem: {
    flexDirection: "row",
    gap: 4,
  },
  label: {
    fontWeight: "bold",
    color: "#64748b",
  },
  value: {
    color: "#0f172a",
  },
  courseSummary: {
    marginBottom: 15,
    borderLeftWidth: 3,
    borderLeftColor: "#1e3a8a",
    paddingLeft: 10,
  },
  courseCode: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#1e3a8a",
  },
  courseName: {
    fontSize: 11,
    color: "#475569",
    marginTop: 2,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    backgroundColor: "#1e3a8a",
    padding: 6,
    marginBottom: 8,
  },
  sectionHeaderText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    minHeight: 25,
    alignItems: "center",
  },
  tableHeader: {
    backgroundColor: "#f1f5f9",
  },
  tableHeaderCell: {
    flex: 1,
    padding: 5,
    fontSize: 9,
    fontWeight: "bold",
    color: "#475569",
  },
  tableCell: {
    flex: 1,
    padding: 5,
    fontSize: 9,
    color: "#1e293b",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 35,
    right: 35,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#94a3b8",
  },
  statsContainer: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 10,
  },
  statBox: {
    flex: 1,
    padding: 8,
    backgroundColor: "#f1f5f9",
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 8,
    color: "#64748b",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#1e3a8a",
  },
});

// Helper to order CLOs: CLO-1, CLO-2, CLO-3...
function cloOrderKey(clo) {
  const idStr = clo.cloCode || clo.cloId || "";
  const match = idStr.match(/\d+/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return parseInt(match[0], 10);
}

export default function StudentCourseReport({
  course,
  attendance,
  marks,
  obe,
  predictions,
  studentName,
  studentId,
}) {
  const code = course?.code || "Course";
  const name = course?.description || course?.title || "";
  const courseType = course?.courseType || "";
  const totalCH = course?.totalCreditHours;
  const theoryCH = course?.theoryCreditHours;
  const labCH = course?.labCreditHours;

  const attendanceSummary = attendance?.summary || {};
  const marksSummary = marks?.summary || {};
  const marksRows = marks?.rows || [];
  const obeClos = (obe?.clos || []).sort((a, b) => cloOrderKey(a) - cloOrderKey(b));

  const predictionSummary = predictions?.summary || {};
  const predictionClos = (predictions?.clos || []).sort(
    (a, b) => cloOrderKey(a) - cloOrderKey(b)
  );

  const Header = () => (
    <View style={styles.universityHeader}>
      <Text style={styles.universityName}>COMSATS University Islamabad</Text>
      <Text style={styles.reportTitle}>Student Performance & OBE Report</Text>
    </View>
  );

  const StudentInfo = () => (
    <View style={styles.studentProfile}>
      <View style={styles.profileItem}>
        <Text style={styles.label}>Student Name:</Text>
        <Text style={styles.value}>{studentName || "N/A"}</Text>
      </View>
      <View style={styles.profileItem}>
        <Text style={styles.label}>Registration No:</Text>
        <Text style={styles.value}>{studentId || "N/A"}</Text>
      </View>
    </View>
  );

  const CourseInfo = () => (
    <View style={styles.courseSummary}>
      <Text style={styles.courseCode}>{code}</Text>
      <Text style={styles.courseName}>{name} ({courseType})</Text>
      <Text style={{ fontSize: 9, color: "#94a3b8", marginTop: 2 }}>
        Credit Hours: {totalCH} ({theoryCH} Theory, {labCH} Lab)
      </Text>
    </View>
  );

  const Footer = ({ pageNumber, totalPages }) => (
    <View style={styles.footer} fixed>
      <Text>Generated on: {new Date().toLocaleDateString()}</Text>
      <Text>InsightED - Academic Management System</Text>
      <Text>Page {pageNumber} of {totalPages}</Text>
    </View>
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Header />
        <StudentInfo />
        <CourseInfo />

        {/* Attendance Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>Attendance Record</Text>
          </View>
          {attendance ? (
            <View style={styles.statsContainer}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Total Classes</Text>
                <Text style={styles.statValue}>{attendanceSummary.totalClasses ?? 0}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Present</Text>
                <Text style={styles.statValue}>{attendanceSummary.present ?? 0}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Percentage</Text>
                <Text style={styles.statValue}>
                  {attendanceSummary.percentage != null ? `${attendanceSummary.percentage}%` : "0%"}
                </Text>
              </View>
            </View>
          ) : (
            <Text style={{ color: "#64748b" }}>No attendance data available.</Text>
          )}
        </View>

        {/* Marks Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>Academic Performance (Marks)</Text>
          </View>
          {marks ? (
            <>
              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Overall Score</Text>
                  <Text style={styles.statValue}>
                    {marksSummary.overallPercent != null ? `${marksSummary.overallPercent}%` : "0%"}
                  </Text>
                </View>
              </View>
              {marksRows.length > 0 && (
                <View style={styles.table}>
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Assessment Component</Text>
                    <Text style={styles.tableHeaderCell}>Type</Text>
                    <Text style={styles.tableHeaderCell}>Obtained</Text>
                    <Text style={styles.tableHeaderCell}>Total</Text>
                    <Text style={styles.tableHeaderCell}>Weight%</Text>
                  </View>
                  {marksRows.map((row, idx) => (
                    <View key={idx} style={styles.tableRow}>
                      <Text style={[styles.tableCell, { flex: 2 }]}>{row.componentName}</Text>
                      <Text style={styles.tableCell}>{row.part || "Theory"}</Text>
                      <Text style={styles.tableCell}>{row.score}</Text>
                      <Text style={styles.tableCell}>{row.maxScore}</Text>
                      <Text style={styles.tableCell}>
                        {row.percent != null ? `${row.percent}%` : "-"}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : (
            <Text style={{ color: "#64748b" }}>No assessment marks recorded.</Text>
          )}
        </View>

        <Footer render={({ pageNumber, totalPages }) => (
          <Footer pageNumber={pageNumber} totalPages={totalPages} />
        )} />
      </Page>

      {/* Page 2: OBE & Predictions */}
      <Page size="A4" style={styles.page}>
        <Header />
        <StudentInfo />

        {/* OBE Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>OBE - CLO Attainment Report</Text>
          </View>
          {obe ? (
            <>
              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Course Attainment</Text>
                  <Text style={styles.statValue}>
                    {obe.overallCoursePercent != null ? `${obe.overallCoursePercent}%` : "0%"}
                  </Text>
                </View>
              </View>
              {obeClos.length > 0 && (
                <View style={styles.table}>
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={styles.tableHeaderCell}>CLO ID</Text>
                    <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>Bloom Level</Text>
                    <Text style={styles.tableHeaderCell}>Attainment %</Text>
                    <Text style={[styles.tableHeaderCell, { flex: 2.5 }]}>Assessment Mapping</Text>
                  </View>
                  {obeClos.map((clo, idx) => (
                    <View key={idx} style={styles.tableRow}>
                      <Text style={styles.tableCell}>{clo.cloId}</Text>
                      <Text style={[styles.tableCell, { flex: 1.5 }]}>{clo.bloom}</Text>
                      <Text style={styles.tableCell}>
                        {clo.attainmentPercent != null ? `${clo.attainmentPercent}%` : "0%"}
                      </Text>
                      <Text style={[styles.tableCell, { flex: 2.5 }]}>
                        {clo.assessments?.join(", ") || "N/A"}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : (
            <Text style={{ color: "#64748b" }}>No OBE data available for this course.</Text>
          )}
        </View>

        {/* Prediction Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionHeaderText}>Learning Analytics & Predictions</Text>
          </View>
          {predictions ? (
            <>
              <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                  <Text style={styles.statLabel}>Avg. Predicted Achievement</Text>
                  <Text style={styles.statValue}>
                    {predictionSummary.avgProbability != null
                      ? `${Math.round(predictionSummary.avgProbability * 100)}%`
                      : "0%"}
                  </Text>
                </View>
              </View>
              {predictionClos.length > 0 && (
                <View style={styles.table}>
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={styles.tableHeaderCell}>CLO</Text>
                    <Text style={styles.tableHeaderCell}>Predicted%</Text>
                    <Text style={styles.tableHeaderCell}>Risk Level</Text>
                    <Text style={[styles.tableHeaderCell, { flex: 2.5 }]}>Recommendation</Text>
                  </View>
                  {predictionClos.map((clo, idx) => {
                    const ml = clo.mlPrediction || {};
                    const riskColor = ml.riskLevel === 'high' ? '#dc2626' : (ml.riskLevel === 'medium' ? '#d97706' : '#16a34a');
                    return (
                      <View key={idx} style={styles.tableRow}>
                        <Text style={styles.tableCell}>{clo.cloCode || clo.cloId}</Text>
                        <Text style={styles.tableCell}>
                          {typeof ml.probability === 'number' ? `${Math.round(ml.probability * 100)}%` : "N/A"}
                        </Text>
                        <Text style={[styles.tableCell, { color: riskColor, fontWeight: 'bold' }]}>
                          {(ml.riskLevel || "Low").toUpperCase()}
                        </Text>
                        <Text style={[styles.tableCell, { flex: 2.5 }]}>{ml.recommendation || "Maintain current study habits."}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </>
          ) : (
            <Text style={{ color: "#64748b" }}>Analytics data currently processing.</Text>
          )}
        </View>

        <Footer render={({ pageNumber, totalPages }) => (
          <Footer pageNumber={pageNumber} totalPages={totalPages} />
        )} />
      </Page>
    </Document>
  );
}

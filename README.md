# InsightED
 
**An Outcome-Based Education (OBE) management system with machine-learning early warnings for Course Learning Outcomes (CLOs).**
 
InsightED helps universities run Outcome-Based Education end to end. Admins define programs, Graduate Attributes (GAs), Program Objectives (POs) and CLOs. Teachers record assessments, marks and attendance. The system calculates CLO, PO and GA attainment automatically. A machine learning service flags students who are at risk of not achieving a CLO, explains why, and suggests interventions while there is still time to act.
 
Built as a Final Year Project for BS Software Engineering at COMSATS University Islamabad.
 
---
 
## Key Features
 
### CLO risk prediction (machine learning)
- A **logistic regression** model predicts whether a student will achieve each CLO (achieved / not achieved), together with a probability and a risk level.
- **Explainable predictions:** SHAP values show which factors (attendance, assessment scores, coverage) drove each prediction.
- **Early warning:** the model is trained on snapshots taken after each assessment, so it can warn students early in the semester instead of after it ends.
- **Model management:** the master admin can view model versions, switch the active model, reload it, and retrain it from the dashboard.
 
### Intervention recommendations
- A rule-based engine maps the main SHAP factors to issue types (attendance, low performance, missing work, low coverage).
- It then suggests interventions that match the student's risk level (critical, high, medium, low), for example tutoring, one-to-one meetings, or a missing-work plan.
 
### OBE management and reporting
- Manage programs, Graduate Attributes, Program Objectives, courses and CLOs.
- Map assessments to CLOs with weights, and calculate CLO attainment automatically.
- Reports for CLO, OBE, PO and GA attainment, plus marks reports.
- Export reports to PDF and Excel.
 
### Role-based dashboards
| Role | What they can do |
| --- | --- |
| **Master Admin** | Manage admin accounts, manage ML model versions, retrain the model |
| **Admin** | Manage programs, GAs, POs, courses, CLOs, students, teachers, enrollments and course assignments; view PO and GA reports |
| **Teacher** | Create assessments, upload marks and attendance (including bulk CSV/Excel upload), view CLO and OBE reports, manage interventions |
| **Student** | View courses, marks, attendance, OBE report and personal CLO predictions |
 
### Security and accounts
- JWT authentication with role-based access control
- Password hashing with bcrypt
- Forgot and reset password by email
- Input validation and rate limiting
 
---
 
## Tech Stack
 
| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, Redux Toolkit, React Router, Tailwind CSS, Recharts, jsPDF, React-PDF, SheetJS (xlsx) |
| **Backend** | Node.js, Express 5, Mongoose, JWT, bcrypt, express-validator, express-rate-limit, Multer, Nodemailer |
| **Database** | MongoDB |
| **ML service** | Python, FastAPI, scikit-learn (logistic regression), SHAP, pandas, NumPy, joblib |
 
---
 
## Architecture
 
```
React frontend (Vite)  ──►  Express REST API (Node.js)  ──►  MongoDB
                                     │
                                     ▼
                     FastAPI CLO Prediction Service (Python)
                     logistic regression + SHAP explanations
```
 
The Express backend builds features from each student's attendance and assessment records, then calls the FastAPI service for predictions. Intervention recommendations are generated in the backend from the prediction and its SHAP explanation.
 
---
 
## Machine Learning Model
 
**Model:** logistic regression with standardized features, trained per student and CLO.
 
**Features used**
 
| Feature | Description |
| --- | --- |
| `attendance_pct` | Attendance percentage in the course |
| `num_mapped_assessments` | Number of assessments mapped to the CLO |
| `avg_mapped_pct` | Average score on CLO-mapped assessments |
| `min_mapped_pct` / `max_mapped_pct` | Lowest and highest score on mapped assessments |
| `weighted_mapped_pct` | Weight-adjusted score on mapped assessments |
| `num_completed_assessments` | Number of mapped assessments completed |
| `coverage_ratio` | Share of the CLO's assessments completed so far |
 
**Validation results** (active model, 20% held-out validation set)
 
| Metric | Score |
| --- | --- |
| ROC-AUC | 0.86 |
| Average precision | 0.84 |
| F1 score | 0.80 |
 
> These results are on **synthetic training data** generated to simulate early-semester student records. Performance on real institutional data may differ.
 
**ML service endpoints**
 
| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Service and model status |
| GET | `/model/info` | Active model metadata and metrics |
| GET | `/model/versions` | List trained model versions |
| POST | `/model/switch` | Switch the active model version |
| POST | `/model/reload` | Reload the active model |
| POST | `/predict` | Predict one CLO for one student |
| POST | `/predict/batch` | Predict many CLOs at once |
 
---
 
## Getting Started
 
### Prerequisites
- Node.js 18 or later
- MongoDB (local or MongoDB Atlas)
- Python 3.10 or later
 
### 1. Clone the repository
```bash
git clone https://github.com/Mashal-Ahmed-Dev/InsightED.git
cd InsightED
```
 
### 2. Start the ML service
```bash
cd clo_Prediction_Service
python -m venv venv
# Windows: venv\Scripts\activate
# macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
pip install shap
python -m app.main
```
The service runs at `http://localhost:8000`. Interactive API docs are at `http://localhost:8000/docs`.
 
### 3. Start the backend
```bash
cd backend
npm install
```
Create a `.env` file in `backend/`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173
CLO_ML_SERVICE_URL=http://localhost:8000
CLO_ML_PYTHON=python
 
# Email settings for password reset
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your_email
EMAIL_PASS=your_email_password
```
Then run:
```bash
node seed.js   # optional: creates the first master admin account (edit the details first)
npm run dev
```
The API runs at `http://localhost:5000/api`.
 
### 4. Start the frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
 
### Retraining the model (optional)
```bash
cd clo_Prediction_Service
python scripts/train_model.py
```
Each run saves a new versioned model under `artifacts/`. The master admin can switch between versions from the dashboard.
 
---
 
## Project Structure
 
```
InsightED/
├── frontend/                  # React + Vite client
│   └── src/
│       ├── api/               # API clients for each resource
│       ├── components/        # Reusable UI components
│       ├── pages/Dashboards/  # Master Admin, Admin, Teacher, Student dashboards
│       ├── routes/            # App routing
│       └── store/             # Redux store
├── backend/                   # Express REST API
│   ├── controllers/
│   ├── models/                # Mongoose schemas
│   ├── routes/
│   ├── services/              # CLO scoring, ML client, interventions
│   ├── middleware/            # Auth, roles, validation
│   └── server.js
└── clo_Prediction_Service/    # FastAPI ML microservice
    ├── app/                   # API, schemas, prediction service
    ├── scripts/               # Training and synthetic data generation
    ├── data/                  # Training datasets
    └── artifacts/             # Versioned trained models
``` 
---
 
## Author
 
**Mashal Ahmed**
[LinkedIn](https://www.linkedin.com/in/mashalahmedswe/) · [GitHub](https://github.com/Mashal-Ahmed-Dev)
 

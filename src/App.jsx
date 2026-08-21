import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ProjectOwnerDashboard from "./pages/ProjectOwnerDashboard";
import CreateProject from "./pages/CreateProject";
import EditProject from "./pages/EditProject";
import CreateIssue from "./pages/CreateIssue";
import IssueDetails from "./pages/IssueDetails";
import EditIssue from "./pages/EditIssue";
import AssigneeDashboard from "./pages/AssigneeDashboard";
import AssigneeIssueDetails from "./pages/AssigneeIssueDetails";
import ProtectedRoute from "./routes/ProtectedRoute";

function App(){
  return(
    <BrowserRouter>
      <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />

      <Route path="/login" element={<Login />} />

      <Route path="/signup" element={<Signup />} />

      <Route element={<ProtectedRoute allowedRole="PROJECT_OWNER" />}>
        <Route path="/dashboard" element={<ProjectOwnerDashboard />} />
        <Route path="/projects/create" element={<CreateProject />} />
        <Route
          path="/projects/:projectId/edit"
          element={<EditProject />}
        />
        <Route path="/issues/create" element={<CreateIssue />} />
        <Route path="/issues/:issueId" element={<IssueDetails />} />
        <Route path="/issues/:issueId/edit" element={<EditIssue />} />
      </Route>

      <Route element={<ProtectedRoute allowedRole="ASSIGNEE" />}>
        <Route
          path="/assignee/dashboard"
          element={<AssigneeDashboard />}
        />
        <Route
          path="/assignee/issues/:issueId"
          element={<AssigneeIssueDetails />}
        />
      </Route>

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />  
      </Routes>
    </BrowserRouter>
  );
}

export default App;
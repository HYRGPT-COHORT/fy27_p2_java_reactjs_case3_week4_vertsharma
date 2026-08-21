import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    deleteProject,
    getIssuesByProject,
    getProjectsByOwner,
    getUserById,
} from '../services/api';

import './ProjectOwnerDashboard.css';

function readStoredUser() {
    try {
        return JSON.parse(
            localStorage.getItem('user') || 'null'
        );
    } catch {
        return null;
    }
}

function formatDate(dateValue) {
    if (!dateValue) {
        return 'Not provided';
    }

    const date = new Date(`${dateValue}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
        return 'Not provided';
    }

    return date.toLocaleDateString();
}

function getProjectId(project) {
    return project.projectId || project.id || '';
}

function getIssueList(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.issues)) {
        return response.issues;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    return [];
}

function ProjectOwnerDashboard() {
    const navigate = useNavigate();
    const storedUser = readStoredUser();

    const userName = storedUser?.name || 'Project Owner';

    const ownerId =
        storedUser?.userId ||
        storedUser?.id ||
        '';

    const [projects, setProjects] = useState([]);
    const [issuesByProject, setIssuesByProject] = useState({});
    const [assigneeNames, setAssigneeNames] = useState({});
    const [searchText, setSearchText] = useState('');
    const [issueCount, setIssueCount] = useState(0);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [loading, setLoading] = useState(true);
    const [issueCountLoading, setIssueCountLoading] =
        useState(true);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadDashboardData() {
            if (!ownerId) {
                if (isMounted) {
                    setServerError(
                        'Unable to find the logged-in user ID.'
                    );
                    setLoading(false);
                    setIssueCountLoading(false);
                }

                return;
            }

            try {
                setLoading(true);
                setIssueCountLoading(true);
                setServerError('');

                const projectResponse =
                    await getProjectsByOwner(ownerId);

                if (!Array.isArray(projectResponse)) {
                    throw new Error(
                        'Unexpected projects response format.'
                    );
                }

                if (isMounted) {
                    setProjects(projectResponse);
                    setLoading(false);
                }

                const issueResponses =
                    await Promise.allSettled(
                        projectResponse.map((project) => {
                            const projectId =
                                getProjectId(project);

                            if (!projectId) {
                                return Promise.resolve([]);
                            }

                            return getIssuesByProject(
                                projectId
                            );
                        })
                    );

                const totalIssues =
                    issueResponses.reduce(
                        (total, result) => {
                            if (
                                result.status !==
                                'fulfilled'
                            ) {
                                return total;
                            }

                            return (
                                total +
                                getIssueList(result.value)
                                    .length
                            );
                        },
                        0
                    );

                const nextIssuesByProject = {};

                projectResponse.forEach((project, index) => {
                    const projectId = getProjectId(project);
                    const result = issueResponses[index];

                    nextIssuesByProject[projectId] =
                        result?.status === 'fulfilled'
                            ? getIssueList(result.value)
                            : [];
                });

                const assigneeIds = [
                    ...new Set(
                        Object.values(nextIssuesByProject)
                            .flat()
                            .map((issue) => issue.assigneeId)
                            .filter(Boolean)
                    ),
                ];

                const assigneeResponses = await Promise.allSettled(
                    assigneeIds.map((assigneeId) =>
                        getUserById(assigneeId)
                    )
                );

                const nextAssigneeNames = {};

                assigneeResponses.forEach((result, index) => {
                    const assigneeId = assigneeIds[index];
                    nextAssigneeNames[assigneeId] =
                        result.status === 'fulfilled'
                            ? result.value.name
                            : assigneeId;
                });

                if (isMounted) {
                    setIssueCount(totalIssues);
                    setIssuesByProject(nextIssuesByProject);
                    setAssigneeNames(nextAssigneeNames);
                }
            } catch (error) {
                console.error(
                    'Unable to load dashboard data:',
                    error
                );

                if (isMounted) {
                    setServerError(
                        error.message ||
                            'Unable to load projects.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                    setIssueCountLoading(false);
                }
            }
        }

        loadDashboardData();

        return () => {
            isMounted = false;
        };
    }, [ownerId]);

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
    };

    const handleCreateIssue = (projectId = '') => {
        const query = projectId
            ? `?projectId=${encodeURIComponent(
                  projectId
              )}`
            : '';

        navigate(`/issues/create${query}`);
    };

    const handleCreateProject = () => {
        navigate('/projects/create');
    };

    const handleDeleteProject = async () => {
        if (!deleteTarget) {
            return;
        }

        try {
            setDeleting(true);
            setDeleteError('');
            await deleteProject(deleteTarget.projectId);
            setProjects((previous) =>
                previous.filter(
                    (project) =>
                        getProjectId(project) !== deleteTarget.projectId
                )
            );
            setIssuesByProject((previous) => {
                const next = { ...previous };
                delete next[deleteTarget.projectId];
                return next;
            });
            setDeleteTarget(null);
        } catch (error) {
            setDeleteError(
                error.message || 'Unable to delete the project.'
            );
        } finally {
            setDeleting(false);
        }
    };

    const normalizedSearch = searchText.trim().toLowerCase();
    const visibleProjects = normalizedSearch
        ? projects.filter((project) => {
              const projectId = getProjectId(project);

              return (issuesByProject[projectId] || []).some(
                  (issue) =>
                      issue.summary?.trim().toLowerCase() ===
                      normalizedSearch
              );
          })
        : projects;

    return (
        <div className="dashboard-page project-owner-dashboard">
            <aside className="dashboard-sidebar">
                <div className="profile-section">
                    <div className="profile-image">
                        {userName.charAt(0).toUpperCase()}
                    </div>

                    <h2>{userName}</h2>

                    <p className="profile-email">
                        {storedUser?.email ||
                            'projectowner@example.com'}
                    </p>

                    <span className="profile-role">
                        Project Owner
                    </span>
                </div>

                <div className="sidebar-stats">
                    <div className="stat-box">
                        <strong>
                            {loading
                                ? '…'
                                : projects.length}
                        </strong>

                        <span>Projects</span>
                    </div>

                    <div className="stat-box">
                        <strong>
                            {issueCountLoading
                                ? '…'
                                : issueCount}
                        </strong>

                        <span>Issues</span>
                    </div>
                </div>

                <nav className="sidebar-navigation">
                    <button
                        className="nav-item active"
                        type="button"
                    >
                        <span>▣</span>
                        Project Dashboard
                    </button>

                    <button
                        className="nav-item"
                        type="button"
                        onClick={handleCreateProject}
                    >
                        <span>＋</span>
                        Create Project
                    </button>

                    <button
                        className="nav-item"
                        type="button"
                        onClick={() =>
                            handleCreateIssue()
                        }
                    >
                        <span>＋</span>
                        Create Issue
                    </button>
                </nav>

                <button
                    className="logout-button"
                    type="button"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </aside>

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div className="dashboard-issue-search">
                        <label htmlFor="issue-summary-search">
                            Search by issue summary
                        </label>
                        <div>
                            <input
                                id="issue-summary-search"
                                type="search"
                                value={searchText}
                                onChange={(event) =>
                                    setSearchText(event.target.value)
                                }
                                placeholder={
                                    issueCountLoading
                                        ? 'Loading issue summaries...'
                                        : 'Enter the complete issue summary'
                                }
                                disabled={issueCountLoading}
                            />
                            {searchText && (
                                <button
                                    type="button"
                                    onClick={() => setSearchText('')}
                                    aria-label="Clear issue search"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="application-title">
                        Issue Tracking System
                    </div>

                    <span className="page-context">
                        Project dashboard
                    </span>
                </header>

                <section className="dashboard-content">
                    <div className="content-heading">
                        <p className="dashboard-eyebrow">
                            Your workspace
                        </p>

                        <h1>Project Dashboard</h1>

                        <p className="dashboard-intro">
                            View and manage the projects
                            assigned to you.
                        </p>

                        {!loading && !serverError && (
                            <p className="project-count">
                                {visibleProjects.length} project
                                {visibleProjects.length === 1
                                    ? ''
                                    : 's'} found
                                {normalizedSearch &&
                                    ` of ${projects.length}`}
                            </p>
                        )}
                    </div>

                    {loading && (
                        <div className="dashboard-message">
                            Loading projects...
                        </div>
                    )}

                    {serverError && (
                        <div
                            className="server-error"
                            role="alert"
                        >
                            {serverError}
                        </div>
                    )}

                    {!loading &&
                        !serverError &&
                        projects.length === 0 && (
                            <div className="no-projects">
                                <h2>No projects yet</h2>

                                <p>
                                    You have not created any
                                    projects yet.
                                </p>

                                <button
                                    type="button"
                                    onClick={
                                        handleCreateProject
                                    }
                                >
                                    Create your first project
                                </button>
                            </div>
                        )}

                    {!loading &&
                        !serverError &&
                        projects.length > 0 && (
                            visibleProjects.length > 0 ? (
                            <div className="dashboard-project-grid">
                                {visibleProjects.map((project) => {
                                    const projectId =
                                        getProjectId(
                                            project
                                        );
                                    const projectIssues =
                                        issuesByProject[
                                            projectId
                                        ] || [];
                                    const projectAssignees = [
                                        ...new Set(
                                            projectIssues
                                                .map(
                                                    (issue) =>
                                                        assigneeNames[
                                                            issue
                                                                .assigneeId
                                                        ] ||
                                                        issue.assigneeId
                                                )
                                                .filter(Boolean)
                                        ),
                                    ];

                                    return (
                                        <article
                                            className="dashboard-project-card"
                                            key={projectId}
                                        >
                                            <div className="project-card-header">
                                                <div>
                                                    <p className="project-label">
                                                        Project
                                                    </p>

                                                    <h2>
                                                        {
                                                            project.projectName
                                                        }
                                                    </h2>
                                                </div>

                                                <div className="project-card-controls">
                                                    <span className="project-status">
                                                        {project.status ||
                                                            'ACTIVE'}
                                                    </span>
                                                    <div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                navigate(
                                                                    `/projects/${projectId}/edit`
                                                                )
                                                            }
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="delete-project-button"
                                                            disabled={
                                                                projectIssues.length > 0
                                                            }
                                                            title={
                                                                projectIssues.length > 0
                                                                    ? 'Projects with issues cannot be deleted'
                                                                    : 'Delete project'
                                                            }
                                                            onClick={() => {
                                                                setDeleteError('');
                                                                setDeleteTarget({
                                                                    projectId,
                                                                    projectName:
                                                                        project.projectName,
                                                                });
                                                            }}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            <p className="project-description">
                                                {project.description ||
                                                    'No description provided.'}
                                            </p>

                                            <div className="project-details">
                                                <div>
                                                    <span>
                                                        Start date
                                                    </span>

                                                    <strong>
                                                        {formatDate(
                                                            project.startDate
                                                        )}
                                                    </strong>
                                                </div>

                                                <div>
                                                    <span>
                                                        End date
                                                    </span>

                                                    <strong>
                                                        {formatDate(
                                                            project.endDate
                                                        )}
                                                    </strong>
                                                </div>

                                            </div>

                                            <div className="project-issues">
                                                <div className="project-issues-heading">
                                                    <span>Issues</span>
                                                    <strong>
                                                        {projectIssues.length}
                                                    </strong>
                                                </div>

                                                {projectIssues.length > 0 &&
                                                    projectAssignees.length > 0 && (
                                                        <p className="project-assignees">
                                                            <span>Assigned to</span>
                                                            {projectAssignees.join(', ')}
                                                        </p>
                                                    )}

                                                {projectIssues.length > 0 && (
                                                    <div className="project-issue-list">
                                                        {projectIssues.map(
                                                            (issue) => (
                                                                <div
                                                                    className="project-issue-row"
                                                                    key={issue.issueId}
                                                                >
                                                                    <div>
                                                                        <strong>
                                                                            {issue.summary}
                                                                        </strong>
                                                                        <span>
                                                                            {issue.status}
                                                                        </span>
                                                                    </div>
                                                                    <div className="project-issue-actions">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                navigate(
                                                                                    `/issues/${issue.issueId}`
                                                                                )
                                                                            }
                                                                        >
                                                                            View
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                navigate(
                                                                                    `/issues/${issue.issueId}/edit`
                                                                                )
                                                                            }
                                                                        >
                                                                            Edit
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <button
                                                className="project-card-action"
                                                type="button"
                                                onClick={() =>
                                                    handleCreateIssue(
                                                        projectId
                                                    )
                                                }
                                            >
                                                Create issue for
                                                this project
                                            </button>
                                        </article>
                                    );
                                })}
                            </div>
                            ) : (
                                <div className="dashboard-message">
                                    No projects contain an issue with that exact summary.
                                </div>
                            )
                        )}
                </section>
            </main>

            {deleteTarget && (
                <div
                    className="project-delete-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (
                            event.target === event.currentTarget &&
                            !deleting
                        ) {
                            setDeleteTarget(null);
                        }
                    }}
                >
                    <div
                        className="project-delete-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-project-title"
                    >
                        <h2 id="delete-project-title">Delete Project?</h2>
                        <p>
                            This will permanently delete{' '}
                            <strong>{deleteTarget.projectName}</strong>.
                        </p>

                        {deleteError && (
                            <div className="server-error" role="alert">
                                {deleteError}
                            </div>
                        )}

                        <div className="project-delete-actions">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleting}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="confirm-delete-button"
                                onClick={handleDeleteProject}
                                disabled={deleting}
                            >
                                {deleting ? 'Deleting...' : 'Delete Project'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ProjectOwnerDashboard;

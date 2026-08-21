import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    getIssueById,
    getProjectById,
    getUserById,
} from '../services/api';
import { useOwnerStats } from '../hooks/useOwnerStats';
import './ProjectOwnerDashboard.css';
import './IssueDetails.css';

function formatDate(dateValue) {
    if (!dateValue) {
        return 'Not provided';
    }

    return new Date(dateValue).toLocaleString();
}

function IssueDetails() {
    const navigate = useNavigate();
    const { issueId } = useParams();
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    const userName = storedUser?.name || 'Project Owner';
    const ownerId = storedUser?.userId || storedUser?.id || '';
    const { projectCount, issueCount, statsLoading } =
        useOwnerStats(ownerId);

    const [issue, setIssue] = useState(null);
    const [loading, setLoading] = useState(true);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadIssue() {
            try {
                setLoading(true);
                setServerError('');

                const issueResponse = await getIssueById(issueId);
                const [projectResult, assigneeResult] =
                    await Promise.allSettled([
                        getProjectById(issueResponse.projectId),
                        getUserById(issueResponse.assigneeId),
                    ]);

                if (isMounted) {
                    setIssue({
                        ...issueResponse,
                        projectName:
                            projectResult.status === 'fulfilled'
                                ? projectResult.value.projectName
                                : issueResponse.projectId,
                        assigneeName:
                            assigneeResult.status === 'fulfilled'
                                ? assigneeResult.value.name
                                : issueResponse.assigneeId,
                        tags: Array.isArray(issueResponse.tags)
                            ? issueResponse.tags
                            : [],
                        comments: [],
                    });
                }
            } catch (error) {
                if (isMounted) {
                    setServerError(
                        error.message || 'Unable to load issue details.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadIssue();

        return () => {
            isMounted = false;
        };
    }, [issueId]);

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
    };

    const pageContent = loading ? (
        <div className="issue-not-found">
            <h1>Loading Issue</h1>
            <p>Please wait while the issue details are loaded.</p>
        </div>
    ) : !issue ? (
        <div className="issue-not-found">
            <h1>Issue Not Found</h1>
            <p>{serverError || 'The requested issue could not be found.'}</p>
            <button onClick={() => navigate('/dashboard')}>
                Back to Dashboard
            </button>
        </div>
    ) : (
        <div className="issue-details-container">
            <div className="issue-details-header">
                <div>
                    <span className="details-issue-id">{issue.issueId}</span>
                    <h1>{issue.summary}</h1>
                </div>

                <div className="details-header-actions">
                    <button
                        className="back-button"
                        onClick={() => navigate('/dashboard')}
                    >
                        Back
                    </button>
                    <button
                        className="edit-button"
                        onClick={() =>
                            navigate(`/issues/${issue.issueId}/edit`)
                        }
                    >
                        Edit Issue
                    </button>
                </div>
            </div>

            <div className="issue-details-layout">
                <div className="issue-main-card">
                    <section className="details-section">
                        <h2>Issue Information</h2>
                        <div className="details-grid">
                            <div className="detail-item">
                                <span>Issue ID</span>
                                <strong>{issue.issueId}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Type</span>
                                <strong>{issue.type || 'Not provided'}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Project</span>
                                <strong>{issue.projectName}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Priority</span>
                                <strong
                                    className={`priority-${issue.priority.toLowerCase()}`}
                                >
                                    {issue.priority}
                                </strong>
                            </div>
                            <div className="detail-item">
                                <span>Story Point</span>
                                <strong>{issue.storyPoint}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Sprint</span>
                                <strong>{issue.sprint}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Status</span>
                                <strong>{issue.status}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Created Date</span>
                                <strong>{formatDate(issue.createdDate)}</strong>
                            </div>
                            <div className="detail-item">
                                <span>Last Updated</span>
                                <strong>
                                    {formatDate(issue.lastUpdatedDate)}
                                </strong>
                            </div>
                        </div>
                    </section>

                    <section className="details-section">
                        <h2>Description</h2>
                        <p className="issue-description-full">
                            {issue.description}
                        </p>
                    </section>

                    <section className="details-section">
                        <h2>Tags</h2>
                        <div className="tags-container">
                            {issue.tags.length > 0 ? (
                                issue.tags.map((tag) => (
                                    <span className="tag" key={tag}>
                                        {tag}
                                    </span>
                                ))
                            ) : (
                                <span className="no-data">No tags</span>
                            )}
                        </div>
                    </section>

                    <section className="details-section">
                        <h2>Comments</h2>
                        <p className="no-data">No comments available.</p>
                    </section>
                </div>

                <aside className="issue-side-card">
                    <h2>Assignee</h2>
                    <div className="assignee-details">
                        <div className="assignee-avatar-fallback">
                            {issue.assigneeName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <strong>{issue.assigneeName}</strong>
                            <span>{issue.assigneeId}</span>
                        </div>
                    </div>

                    <div className="side-divider" />
                    <div className="side-information">
                        <span>Status</span>
                        <strong>{issue.status}</strong>
                    </div>
                    <div className="side-information">
                        <span>Priority</span>
                        <strong>{issue.priority}</strong>
                    </div>
                    <div className="side-information">
                        <span>Story Point</span>
                        <strong>{issue.storyPoint}</strong>
                    </div>
                    <div className="side-information">
                        <span>Sprint</span>
                        <strong>{issue.sprint}</strong>
                    </div>
                </aside>
            </div>
        </div>
    );

    return (
        <div className="dashboard-page issue-details-page">
            <aside className="dashboard-sidebar">
                <div className="profile-section">
                    <div className="profile-image">
                        {userName.charAt(0).toUpperCase()}
                    </div>
                    <h2>{userName}</h2>
                    <p className="profile-email">
                        {storedUser?.email || 'projectowner@example.com'}
                    </p>
                    <span className="profile-role">Project Owner</span>
                </div>

                <div className="sidebar-stats">
                    <div className="stat-box">
                        <strong>
                            {statsLoading ? '…' : projectCount}
                        </strong>
                        <span>Projects</span>
                    </div>
                    <div className="stat-box">
                        <strong>
                            {statsLoading ? '…' : issueCount}
                        </strong>
                        <span>Issues</span>
                    </div>
                </div>

                <nav className="sidebar-navigation">
                    <button
                        className="nav-item active"
                        onClick={() => navigate('/dashboard')}
                    >
                        <span>▣</span>
                        Project Dashboard
                    </button>
                    <button
                        className="nav-item"
                        onClick={() => navigate('/projects/create')}
                    >
                        <span>＋</span>
                        Create Project
                    </button>
                    <button
                        className="nav-item"
                        onClick={() => navigate('/issues/create')}
                    >
                        <span>＋</span>
                        Create Issue
                    </button>
                </nav>

                <button className="logout-button" onClick={handleLogout}>
                    Logout
                </button>
            </aside>

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div className="application-title">
                        Issue Tracking System
                    </div>
                    <span className="page-context">Issue details</span>
                </header>
                <section className="dashboard-content">{pageContent}</section>
            </main>
        </div>
    );
}

export default IssueDetails;

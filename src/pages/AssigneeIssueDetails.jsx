import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    getIssueById,
    getProjectById,
    updateIssue,
} from '../services/api';
import './AssigneeDashboard.css';
import './IssueDetails.css';
import './AssigneeIssueDetails.css';

const STATUSES = ['TO-DO', 'DEVELOPMENT', 'TESTING', 'COMPLETED'];

function AssigneeIssueDetails() {
    const navigate = useNavigate();
    const { issueId } = useParams();
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    const userName = storedUser?.name || 'Assignee';
    const userEmail = storedUser?.email || 'assignee@example.com';

    const [issue, setIssue] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedStatus, setSelectedStatus] = useState('');
    const [savingStatus, setSavingStatus] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadIssue() {
            try {
                setLoading(true);
                setServerError('');

                const issueResponse = await getIssueById(issueId);
                let projectName = issueResponse.projectId;

                try {
                    const project = await getProjectById(
                        issueResponse.projectId
                    );
                    projectName = project.projectName;
                } catch {
                    projectName = issueResponse.projectId;
                }

                if (isMounted) {
                    setIssue({
                        ...issueResponse,
                        projectName,
                        tags: Array.isArray(issueResponse.tags)
                            ? issueResponse.tags
                            : [],
                    });
                            setSelectedStatus(issueResponse.status);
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

    const handleStatusUpdate = async () => {
        if (!issue || selectedStatus === issue.status) {
            return;
        }

        try {
            setSavingStatus(true);
            setServerError('');

            const updatedIssue = await updateIssue(issue.issueId, {
                summary: issue.summary,
                projectId: issue.projectId,
                description: issue.description,
                priority: issue.priority,
                assigneeId: issue.assigneeId,
                type: issue.type,
                tags: issue.tags,
                storyPoint: issue.storyPoint,
                sprint: issue.sprint,
                status: selectedStatus,
            });

            setIssue((previous) => ({
                ...previous,
                ...updatedIssue,
                projectName: previous.projectName,
                tags: Array.isArray(updatedIssue.tags)
                    ? updatedIssue.tags
                    : previous.tags,
            }));
        } catch (error) {
            setServerError(
                error.message || 'Unable to update issue status.'
            );
        } finally {
            setSavingStatus(false);
        }
    };

    return (
        <div className="assignee-dashboard-page assignee-issue-details-page">
            <aside className="assignee-sidebar">
                <div className="assignee-profile">
                    <div className="assignee-profile-fallback">
                        {userName.charAt(0).toUpperCase()}
                    </div>
                    <h2>{userName}</h2>
                    <p>{userEmail}</p>
                    <span>Assignee</span>
                </div>

                <div className="assignee-summary">
                    <div>
                        <strong>{issue ? 1 : 0}</strong>
                        <span>Selected Issue</span>
                    </div>
                </div>

                <nav className="assignee-navigation">
                    <button
                        className="assignee-nav-item active"
                        onClick={() => navigate('/assignee/dashboard')}
                    >
                        <span>▣</span>
                        My Issues
                    </button>
                </nav>

                <button className="assignee-logout" onClick={handleLogout}>
                    Logout
                </button>
            </aside>

            <main className="assignee-main">
                <header className="assignee-header">
                    <div className="assignee-title">
                        Issue Tracking System
                    </div>
                    <span className="assignee-page-context">
                        Issue details
                    </span>
                </header>

                <section className="assignee-content">
                    {loading ? (
                        <div className="assignee-issue-not-found">
                            <h1>Loading Issue</h1>
                            <p>Please wait while the issue is loaded.</p>
                        </div>
                    ) : !issue ? (
                        <div className="assignee-issue-not-found">
                            <span className="assignee-details-eyebrow">
                                Issue {issueId || 'requested'}
                            </span>
                            <h1>Issue Unavailable</h1>
                            <p>{serverError}</p>
                            <button
                                onClick={() =>
                                    navigate('/assignee/dashboard')
                                }
                            >
                                Back to My Issues
                            </button>
                        </div>
                    ) : (
                        <div className="issue-details-container">
                            <div className="issue-details-header">
                                <div>
                                    <span className="details-issue-id">
                                        {issue.issueId}
                                    </span>
                                    <h1>{issue.summary}</h1>
                                </div>
                                <button
                                    className="back-button"
                                    onClick={() =>
                                        navigate('/assignee/dashboard')
                                    }
                                >
                                    Back to My Issues
                                </button>
                            </div>

                            <div className="issue-details-layout">
                                <div className="issue-main-card">
                                    <section className="details-section">
                                        <h2>Issue Information</h2>
                                        <div className="details-grid">
                                            <div className="detail-item">
                                                <span>Type</span>
                                                <strong>{issue.type}</strong>
                                            </div>
                                            <div className="detail-item">
                                                <span>Project</span>
                                                <strong>
                                                    {issue.projectName}
                                                </strong>
                                            </div>
                                            <div className="detail-item">
                                                <span>Priority</span>
                                                <strong>
                                                    {issue.priority}
                                                </strong>
                                            </div>
                                            <div className="detail-item">
                                                <span>Status</span>
                                                <strong>{issue.status}</strong>
                                            </div>
                                            <div className="detail-item">
                                                <span>Story Point</span>
                                                <strong>
                                                    {issue.storyPoint}
                                                </strong>
                                            </div>
                                            <div className="detail-item">
                                                <span>Sprint</span>
                                                <strong>{issue.sprint}</strong>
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
                                                    <span
                                                        className="tag"
                                                        key={tag}
                                                    >
                                                        {tag}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="no-data">
                                                    No tags
                                                </span>
                                            )}
                                        </div>
                                    </section>
                                </div>

                                <aside className="issue-side-card">
                                    <h2>Assignment</h2>
                                    <div className="side-information">
                                        <span>Assignee ID</span>
                                        <strong>{issue.assigneeId}</strong>
                                    </div>
                                    <div className="side-information">
                                        <span>Status</span>
                                        <strong>{issue.status}</strong>
                                    </div>
                                    <div className="side-information">
                                        <span>Priority</span>
                                        <strong>{issue.priority}</strong>
                                    </div>

                                    <div className="assignee-status-control">
                                        <label htmlFor="assignee-status-update">
                                            Change Status
                                        </label>
                                        <select
                                            id="assignee-status-update"
                                            value={selectedStatus}
                                            onChange={(event) =>
                                                setSelectedStatus(
                                                    event.target.value
                                                )
                                            }
                                            disabled={savingStatus}
                                        >
                                            {STATUSES.map((status) => (
                                                <option
                                                    key={status}
                                                    value={status}
                                                >
                                                    {status}
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={handleStatusUpdate}
                                            disabled={
                                                savingStatus ||
                                                selectedStatus === issue.status
                                            }
                                        >
                                            {savingStatus
                                                ? 'Saving...'
                                                : 'Update Status'}
                                        </button>
                                        {serverError && (
                                            <p role="alert">{serverError}</p>
                                        )}
                                    </div>
                                </aside>
                            </div>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

export default AssigneeIssueDetails;

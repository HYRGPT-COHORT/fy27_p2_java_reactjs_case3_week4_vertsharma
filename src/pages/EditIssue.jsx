import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    getAssignees,
    getIssueById,
    getProjectsByOwner,
    updateIssue,
} from '../services/api';
import './ProjectOwnerDashboard.css';
import './CreateIssue.css';
import './EditIssue.css';

const ISSUE_TYPES = ['BUG', 'TASK', 'STORY', 'IMPROVEMENT'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const SPRINTS = ['Sprint 1', 'Sprint 2', 'Sprint 3'];
const STATUSES = ['TO-DO', 'DEVELOPMENT', 'TESTING', 'COMPLETED'];

function EditIssue() {
    const navigate = useNavigate();
    const { issueId } = useParams();
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    const userName = storedUser?.name || 'Project Owner';
    const ownerId = storedUser?.userId || storedUser?.id || '';

    const [formData, setFormData] = useState(null);
    const [projects, setProjects] = useState([]);
    const [assignees, setAssignees] = useState([]);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadForm() {
            try {
                setLoading(true);
                setServerError('');

                const [issue, ownerProjects, users] = await Promise.all([
                    getIssueById(issueId),
                    ownerId ? getProjectsByOwner(ownerId) : Promise.resolve([]),
                    getAssignees(),
                ]);

                if (isMounted) {
                    setProjects(Array.isArray(ownerProjects) ? ownerProjects : []);
                    setAssignees(Array.isArray(users) ? users : []);
                    setFormData({
                        summary: issue.summary || '',
                        type: issue.type || '',
                        projectId: issue.projectId || '',
                        description: issue.description || '',
                        priority: issue.priority || '',
                        assigneeId: issue.assigneeId || '',
                        tags: Array.isArray(issue.tags)
                            ? issue.tags.join(', ')
                            : '',
                        storyPoint: String(issue.storyPoint || ''),
                        sprint: issue.sprint || '',
                        status: issue.status || 'TO-DO',
                    });
                }
            } catch (error) {
                if (isMounted) {
                    setServerError(
                        error.message || 'Unable to load the issue.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadForm();

        return () => {
            isMounted = false;
        };
    }, [issueId, ownerId]);

    const validateForm = () => {
        const nextErrors = {};

        if (!formData.summary.trim()) nextErrors.summary = 'Summary is required';
        if (!formData.type) nextErrors.type = 'Issue type is required';
        if (!formData.projectId) nextErrors.projectId = 'Project is required';
        if (!formData.description.trim()) {
            nextErrors.description = 'Description is required';
        }
        if (!formData.priority) nextErrors.priority = 'Priority is required';
        if (!formData.assigneeId) nextErrors.assigneeId = 'Assignee is required';
        if (!formData.storyPoint || Number(formData.storyPoint) <= 0) {
            nextErrors.storyPoint = 'Story point must be greater than 0';
        }
        if (!formData.sprint) nextErrors.sprint = 'Sprint is required';
        if (!formData.status) nextErrors.status = 'Status is required';

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
        setErrors((previous) => ({ ...previous, [name]: '' }));
        setServerError('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validateForm()) return;

        try {
            setSaving(true);
            setServerError('');
            await updateIssue(issueId, {
                ...formData,
                tags: formData.tags
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                storyPoint: Number(formData.storyPoint),
            });
            navigate(`/issues/${issueId}`);
        } catch (error) {
            setServerError(
                error.message || 'Unable to update issue. Please try again.'
            );
        } finally {
            setSaving(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
    };

    const isFormValid =
        formData &&
        formData.summary.trim() !== '' &&
        formData.type !== '' &&
        formData.projectId !== '' &&
        formData.description.trim() !== '' &&
        formData.priority !== '' &&
        formData.assigneeId !== '' &&
        Number(formData.storyPoint) > 0 &&
        formData.sprint !== '' &&
        formData.status !== '';

    return (
        <div className="dashboard-page edit-issue-page create-issue-page">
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
                        <strong>{projects.length}</strong>
                        <span>Projects</span>
                    </div>
                    <div className="stat-box">
                        <strong>{formData ? 1 : 0}</strong>
                        <span>Selected Issue</span>
                    </div>
                </div>

                <nav className="sidebar-navigation">
                    <button
                        className="nav-item"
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
                    <span className="page-context">Edit issue</span>
                </header>

                <section className="dashboard-content">
                    {loading ? (
                        <div className="edit-issue-card">
                            <h1>Loading Issue</h1>
                            <p className="edit-issue-message">
                                Please wait while the issue is loaded.
                            </p>
                        </div>
                    ) : !formData ? (
                        <div className="edit-issue-card">
                            <h1>Issue Unavailable</h1>
                            <p className="edit-issue-message">{serverError}</p>
                            <div className="edit-issue-actions">
                                <button
                                    className="secondary-button"
                                    onClick={() => navigate('/dashboard')}
                                >
                                    Back to Dashboard
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="create-issue-card">
                            <div className="create-issue-header">
                                <p className="eyebrow">Issue management</p>
                                <h1>Edit Issue</h1>
                                <p>{issueId}</p>
                            </div>

                            <form onSubmit={handleSubmit} noValidate>
                                <div className="issue-form-grid">
                                    <div className="form-group">
                                        <label htmlFor="summary">Summary</label>
                                        <input
                                            id="summary"
                                            name="summary"
                                            value={formData.summary}
                                            onChange={handleChange}
                                            disabled={saving}
                                        />
                                        {errors.summary && (
                                            <p className="field-error">
                                                {errors.summary}
                                            </p>
                                        )}
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="type">Type</label>
                                        <select
                                            id="type"
                                            name="type"
                                            value={formData.type}
                                            onChange={handleChange}
                                            disabled={saving}
                                        >
                                            {ISSUE_TYPES.map((type) => (
                                                <option key={type} value={type}>
                                                    {type}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="projectId">Project</label>
                                        <select
                                            id="projectId"
                                            name="projectId"
                                            value={formData.projectId}
                                            onChange={handleChange}
                                            disabled={saving}
                                        >
                                            {!projects.some(
                                                (project) =>
                                                    project.projectId ===
                                                    formData.projectId
                                            ) && (
                                                <option value={formData.projectId}>
                                                    {formData.projectId}
                                                </option>
                                            )}
                                            {projects.map((project) => (
                                                <option
                                                    key={project.projectId}
                                                    value={project.projectId}
                                                >
                                                    {project.projectName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="assigneeId">Assignee</label>
                                        <select
                                            id="assigneeId"
                                            name="assigneeId"
                                            value={formData.assigneeId}
                                            onChange={handleChange}
                                            disabled={saving}
                                        >
                                            {assignees.map((assignee) => (
                                                <option
                                                    key={assignee.userId}
                                                    value={assignee.userId}
                                                >
                                                    {assignee.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="description">Description</label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        rows="5"
                                        value={formData.description}
                                        onChange={handleChange}
                                        disabled={saving}
                                    />
                                </div>

                                <div className="issue-form-grid">
                                    <div className="form-group">
                                        <label htmlFor="priority">Priority</label>
                                        <select
                                            id="priority"
                                            name="priority"
                                            value={formData.priority}
                                            onChange={handleChange}
                                            disabled={saving}
                                        >
                                            {PRIORITIES.map((priority) => (
                                                <option
                                                    key={priority}
                                                    value={priority}
                                                >
                                                    {priority}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="status">Status</label>
                                        <select
                                            id="status"
                                            name="status"
                                            value={formData.status}
                                            onChange={handleChange}
                                            disabled={saving}
                                        >
                                            {STATUSES.map((status) => (
                                                <option key={status} value={status}>
                                                    {status}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="storyPoint">
                                            Story Point
                                        </label>
                                        <input
                                            id="storyPoint"
                                            name="storyPoint"
                                            type="number"
                                            min="1"
                                            value={formData.storyPoint}
                                            onChange={handleChange}
                                            disabled={saving}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="sprint">Sprint</label>
                                        <select
                                            id="sprint"
                                            name="sprint"
                                            value={formData.sprint}
                                            onChange={handleChange}
                                            disabled={saving}
                                        >
                                            {SPRINTS.map((sprint) => (
                                                <option key={sprint} value={sprint}>
                                                    {sprint}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="tags">Tags</label>
                                    <input
                                        id="tags"
                                        name="tags"
                                        value={formData.tags}
                                        onChange={handleChange}
                                        placeholder="frontend, urgent"
                                        disabled={saving}
                                    />
                                </div>

                                {serverError && (
                                    <div className="server-error" role="alert">
                                        {serverError}
                                    </div>
                                )}

                                <div className="form-actions">
                                    <button
                                        type="button"
                                        className="cancel-button"
                                        onClick={() =>
                                            navigate(`/issues/${issueId}`)
                                        }
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="create-button"
                                        disabled={!isFormValid || saving}
                                    >
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

export default EditIssue;

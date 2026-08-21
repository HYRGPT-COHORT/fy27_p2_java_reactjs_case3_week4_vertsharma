import { useEffect, useState } from 'react';
import {
    useNavigate,
    useSearchParams,
} from 'react-router-dom';

import {
    createIssue,
    getAssignees,
    getIssuesByOwner,
    getProjectsByOwner,
} from '../services/api';

import './ProjectOwnerDashboard.css'; 
import './CreateIssue.css';

const ISSUE_TYPES = [
    'Bug',
    'Task',
    'Story',
    'Improvement',
];

const PRIORITIES = [
    'Low',
    'Medium',
    'High',
    'Critical',
];

const SPRINTS = [
    'Sprint 1',
    'Sprint 2',
    'Sprint 3',
];

function readStoredUser() {
    try {
        return JSON.parse(
            localStorage.getItem('user') || 'null'
        );
    } catch {
        return null;
    }
}

function getArrayResponse(response, propertyNames = []) {
    if (Array.isArray(response)) {
        return response;
    }

    const possibleProperties = [
        ...propertyNames,
        'data',
        'items',
        'users',
        'assignees',
    ];

    for (const propertyName of possibleProperties) {
        if (Array.isArray(response?.[propertyName])) {
            return response[propertyName];
        }
    }

    return [];
}

function getProjectId(project) {
    return String(
        project?.projectId ||
            project?.id ||
            ''
    );
}

function getAssigneeId(assignee) {
    if (typeof assignee === 'string') {
        return assignee;
    }

    return String(
        assignee?.userId ||
            assignee?.assigneeId ||
            assignee?.employeeId ||
            assignee?.user_id ||
            assignee?.id ||
            ''
    );
}

function getAssigneeLabel(assignee) {
    if (typeof assignee === 'string') {
        return assignee;
    }

    return (
        assignee?.name ||
        assignee?.fullName ||
        assignee?.username ||
        assignee?.email ||
        getAssigneeId(assignee)
    );
}

function CreateIssue() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const storedUser = readStoredUser();
    const userName = storedUser?.name || 'Project Owner';

    const ownerId =
        storedUser?.userId ||
        storedUser?.id ||
        '';

    const projectIdFromUrl =
        searchParams.get('projectId') || '';

    const [projects, setProjects] = useState([]);
    const [issueCount, setIssueCount] = useState(0);
    const [assignees, setAssignees] = useState([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [assigneeError, setAssigneeError] =
        useState('');

    const [formData, setFormData] = useState({
        summary: '',
        type: '',
        projectId: projectIdFromUrl,
        description: '',
        priority: '',
        assigneeId: '',
        tags: '',
        storyPoint: '',
        sprint: '',
        status: 'TO-DO',
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadPageData() {
            if (!ownerId) {
                if (isMounted) {
                    setServerError(
                        'Unable to find the logged-in user ID.'
                    );
                    setPageLoading(false);
                }

                return;
            }

            try {
                setPageLoading(true);
                setServerError('');
                setAssigneeError('');

                const projectResponse =
                    await getProjectsByOwner(ownerId);

                const ownerProjects =
                    getArrayResponse(
                        projectResponse,
                        ['projects']
                    );

                let availableAssignees = [];
                let ownerIssueCount = 0;

                try {
                    const assigneeResponse =
                        await getAssignees();

                    availableAssignees =
                        getArrayResponse(
                            assigneeResponse,
                            [
                                'assignees',
                                'users',
                            ]
                        );
                } catch (error) {
                    console.error(
                        'Unable to load assignees:',
                        error
                    );

                    if (isMounted) {
                        setAssigneeError(
                            'Assignees could not be loaded.'
                        );
                    }
                }

                try {
                    const issueResponse =
                        await getIssuesByOwner(ownerId);

                    ownerIssueCount = getArrayResponse(
                        issueResponse,
                        ['issues']
                    ).length;
                } catch (error) {
                    console.error(
                        'Unable to load issue count:',
                        error
                    );
                }

                const projectExists =
                    ownerProjects.some(
                        (project) =>
                            getProjectId(project) ===
                            projectIdFromUrl
                    );

                if (isMounted) {
                    setProjects(ownerProjects);
                    setAssignees(
                        availableAssignees
                    );
                    setIssueCount(ownerIssueCount);

                    setFormData((previous) => ({
                        ...previous,
                        projectId: projectExists
                            ? projectIdFromUrl
                            : '',
                    }));

                    setPageLoading(false);
                }
            } catch (error) {
                console.error(
                    'Unable to load Create Issue data:',
                    error
                );

                if (isMounted) {
                    setServerError(
                        error.message ||
                            'Unable to load projects.'
                    );
                    setPageLoading(false);
                }
            }
        }

        loadPageData();

        return () => {
            isMounted = false;
        };
    }, [ownerId, projectIdFromUrl]);

    const selectedProject = projects.find(
        (project) =>
            getProjectId(project) ===
            formData.projectId
    );

    const projectAssignees = getArrayResponse(
        selectedProject,
        ['assignees']
    );

    const availableAssignees =
        assignees.length > 0
            ? assignees
            : projectAssignees;

    const assigneeOptions =
        availableAssignees.filter(
            (assignee) => getAssigneeId(assignee)
        );

    const validateForm = () => {
        const newErrors = {};

        if (!formData.summary.trim()) {
            newErrors.summary =
                'Summary is required';
        }

        if (!formData.type) {
            newErrors.type =
                'Issue type is required';
        }

        if (!formData.projectId) {
            newErrors.projectId =
                'Project is required';
        }

        if (!formData.description.trim()) {
            newErrors.description =
                'Description is required';
        }

        if (!formData.priority) {
            newErrors.priority =
                'Priority is required';
        }

        if (!formData.assigneeId) {
            newErrors.assigneeId =
                'Assignee is required';
        }

        if (
            formData.storyPoint === '' ||
            Number(formData.storyPoint) <= 0
        ) {
            newErrors.storyPoint =
                'Story point must be greater than 0';
        }

        if (!formData.sprint) {
            newErrors.sprint =
                'Sprint is required';
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    function handleChange(event) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
            ...(name === 'projectId'
                ? { assigneeId: '' }
                : {}),
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: '',
            ...(name === 'projectId'
                ? { assigneeId: '' }
                : {}),
        }));

        setServerError('');
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        setServerError('');

        try {
            const issueData = {
                summary: formData.summary,
                type: formData.type,
                projectId: formData.projectId,
                description: formData.description,
                priority: formData.priority,
                assigneeId: formData.assigneeId,
                tags: formData.tags
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                storyPoint: Number(
                    formData.storyPoint
                ),
                sprint: formData.sprint,
            };

            await createIssue(issueData);

            navigate('/dashboard');
        } catch (error) {
            setServerError(
                error.message ||
                    'Unable to create issue. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    }

    const isFormValid =
        formData.summary.trim() !== '' &&
        formData.type !== '' &&
        formData.projectId !== '' &&
        formData.description.trim() !== '' &&
        formData.priority !== '' &&
        formData.assigneeId !== '' &&
        formData.storyPoint !== '' &&
        Number(formData.storyPoint) > 0 &&
        formData.sprint !== '';

    function handleLogout() {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
    }

    return (
        <div className="dashboard-page create-issue-page">
            <aside className="dashboard-sidebar">
                <div className="profile-section">
                    <div className="profile-image">
                        {userName
                            .charAt(0)
                            .toUpperCase()}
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
                            {pageLoading
                                ? '…'
                                : projects.length}
                        </strong>
                        <span>Projects</span>
                    </div>

                    <div className="stat-box">
                        <strong>
                            {pageLoading ? '…' : issueCount}
                        </strong>
                        <span>Issues</span>
                    </div>
                </div>

                <nav className="sidebar-navigation">
                    <button
                        className="nav-item"
                        type="button"
                        onClick={() =>
                            navigate('/dashboard')
                        }
                    >
                        <span>▣</span>
                        Project Dashboard
                    </button>

                    <button
                        className="nav-item"
                        type="button"
                        onClick={() =>
                            navigate(
                                '/projects/create'
                            )
                        }
                    >
                        <span>＋</span>
                        Create Project
                    </button>

                    <button
                        className="nav-item active"
                        type="button"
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
                    <div className="application-title">
                        Issue Tracking System
                    </div>

                    <span className="page-context">
                        Issue setup
                    </span>
                </header>

                <section className="dashboard-content">
                    <div className="create-issue-card">
                        <div className="create-issue-header">
                            <p className="eyebrow">
                                Work item management
                            </p>

                            <h1>Create Issue</h1>

                            <p>
                                Create a new issue for the
                                Issue Tracking System
                            </p>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            noValidate
                        >
                            <div className="issue-form-grid">
                                <div className="form-group">
                                    <label htmlFor="summary">
                                        Summary
                                    </label>

                                    <input
                                        id="summary"
                                        name="summary"
                                        type="text"
                                        value={
                                            formData.summary
                                        }
                                        onChange={handleChange}
                                        placeholder="Enter issue summary"
                                        disabled={loading}
                                    />

                                    {errors.summary && (
                                        <p className="field-error">
                                            {
                                                errors.summary
                                            }
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="type">
                                        Type
                                    </label>

                                    <select
                                        id="type"
                                        name="type"
                                        value={formData.type}
                                        onChange={handleChange}
                                        disabled={
                                            loading ||
                                            pageLoading
                                        }
                                    >
                                        <option value="">
                                            Select Type
                                        </option>

                                        {ISSUE_TYPES.map(
                                            (type) => (
                                                <option
                                                    key={type}
                                                    value={type}
                                                >
                                                    {type}
                                                </option>
                                            )
                                        )}
                                    </select>

                                    {errors.type && (
                                        <p className="field-error">
                                            {errors.type}
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="projectId">
                                        Project
                                    </label>

                                    <select
                                        id="projectId"
                                        name="projectId"
                                        value={
                                            formData.projectId
                                        }
                                        onChange={handleChange}
                                        disabled={
                                            loading ||
                                            pageLoading
                                        }
                                    >
                                        <option value="">
                                            Select Project
                                        </option>

                                        {projects.length ===
                                            0 && (
                                            <option
                                                value=""
                                                disabled
                                            >
                                                No projects
                                                available
                                            </option>
                                        )}

                                        {projects.map(
                                            (project) => {
                                                const projectId =
                                                    getProjectId(
                                                        project
                                                    );

                                                return (
                                                    <option
                                                        key={
                                                            projectId
                                                        }
                                                        value={
                                                            projectId
                                                        }
                                                    >
                                                        {
                                                            project.projectName
                                                        }
                                                    </option>
                                                );
                                            }
                                        )}
                                    </select>

                                    {errors.projectId && (
                                        <p className="field-error">
                                            {
                                                errors.projectId
                                            }
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="form-group">
                                <label htmlFor="description">
                                    Description
                                </label>

                                <textarea
                                    id="description"
                                    name="description"
                                    value={
                                        formData.description
                                    }
                                    onChange={handleChange}
                                    placeholder="Describe the issue"
                                    rows="5"
                                    disabled={loading}
                                />

                                {errors.description && (
                                    <p className="field-error">
                                        {
                                            errors.description
                                        }
                                    </p>
                                )}
                            </div>

                            <div className="issue-form-grid">
                                <div className="form-group">
                                    <label htmlFor="priority">
                                        Priority
                                    </label>

                                    <select
                                        id="priority"
                                        name="priority"
                                        value={
                                            formData.priority
                                        }
                                        onChange={handleChange}
                                        disabled={loading}
                                    >
                                        <option value="">
                                            Select Priority
                                        </option>

                                        {PRIORITIES.map(
                                            (priority) => (
                                                <option
                                                    key={priority}
                                                    value={
                                                        priority
                                                    }
                                                >
                                                    {priority}
                                                </option>
                                            )
                                        )}
                                    </select>

                                    {errors.priority && (
                                        <p className="field-error">
                                            {
                                                errors.priority
                                            }
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="assigneeId">
                                        Assignee
                                    </label>

                                    <select
                                        id="assigneeId"
                                        name="assigneeId"
                                        value={
                                            formData.assigneeId
                                        }
                                        onChange={handleChange}
                                        disabled={
                                            loading ||
                                            pageLoading
                                        }
                                    >
                                        <option value="">
                                            Select Assignee
                                        </option>

                                        {assigneeOptions.length ===
                                            0 && (
                                            <option
                                                value=""
                                                disabled
                                            >
                                                {assigneeError ||
                                                    'No assignees available'}
                                            </option>
                                        )}

                                        {assigneeOptions.map(
                                            (assignee) => {
                                                const assigneeId =
                                                    getAssigneeId(
                                                        assignee
                                                    );

                                                return (
                                                    <option
                                                        key={
                                                            assigneeId
                                                        }
                                                        value={
                                                            assigneeId
                                                        }
                                                    >
                                                        {getAssigneeLabel(
                                                            assignee
                                                        )}
                                                    </option>
                                                );
                                            }
                                        )}
                                    </select>

                                    {errors.assigneeId && (
                                        <p className="field-error">
                                            {
                                                errors.assigneeId
                                            }
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="tags">
                                        Tags
                                    </label>

                                    <input
                                        id="tags"
                                        name="tags"
                                        type="text"
                                        value={formData.tags}
                                        onChange={handleChange}
                                        placeholder="e.g. frontend, urgent"
                                        disabled={loading}
                                    />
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
                                        value={
                                            formData.storyPoint
                                        }
                                        onChange={handleChange}
                                        placeholder="Enter story point"
                                        disabled={loading}
                                    />

                                    {errors.storyPoint && (
                                        <p className="field-error">
                                            {
                                                errors.storyPoint
                                            }
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="sprint">
                                        Sprint
                                    </label>

                                    <select
                                        id="sprint"
                                        name="sprint"
                                        value={formData.sprint}
                                        onChange={handleChange}
                                        disabled={loading}
                                    >
                                        <option value="">
                                            Select Sprint
                                        </option>

                                        {SPRINTS.map(
                                            (sprint) => (
                                                <option
                                                    key={sprint}
                                                    value={sprint}
                                                >
                                                    {sprint}
                                                </option>
                                            )
                                        )}
                                    </select>

                                    {errors.sprint && (
                                        <p className="field-error">
                                            {errors.sprint}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {serverError && (
                                <div className="server-error">
                                    {serverError}
                                </div>
                            )}

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() =>
                                        navigate(
                                            '/dashboard'
                                        )
                                    }
                                    disabled={loading}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="create-button"
                                    disabled={
                                        !isFormValid ||
                                        loading ||
                                        pageLoading
                                    }
                                >
                                    {loading
                                        ? 'Creating...'
                                        : 'Create Issue'}
                                </button>
                            </div>
                        </form>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default CreateIssue;

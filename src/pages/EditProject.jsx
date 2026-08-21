import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    getProjectById,
    updateProject,
} from '../services/api';
import { useOwnerStats } from '../hooks/useOwnerStats';
import './ProjectOwnerDashboard.css';
import './CreateProject.css';

function EditProject() {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
    const userName = storedUser?.name || 'Project Owner';
    const ownerId = storedUser?.userId || storedUser?.id || '';
    const { projectCount, issueCount, statsLoading } =
        useOwnerStats(ownerId);

    const [formData, setFormData] = useState(null);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [serverError, setServerError] = useState('');

    useEffect(() => {
        let isMounted = true;

        async function loadProject() {
            try {
                setLoading(true);
                setServerError('');
                const project = await getProjectById(projectId);

                if (project.owner !== ownerId) {
                    throw new Error(
                        'You can only edit projects that you own.'
                    );
                }

                if (isMounted) {
                    setFormData({
                        projectName: project.projectName || '',
                        description: project.description || '',
                        owner: project.owner,
                        startDate: project.startDate || '',
                        endDate: project.endDate || '',
                    });
                }
            } catch (error) {
                if (isMounted) {
                    setServerError(
                        error.message || 'Unable to load the project.'
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadProject();

        return () => {
            isMounted = false;
        };
    }, [ownerId, projectId]);

    const validateForm = () => {
        const nextErrors = {};
        const namePattern = /^[a-zA-Z0-9\s/_\-.]+$/;

        if (!formData.projectName.trim()) {
            nextErrors.projectName = 'Project name is required';
        } else if (formData.projectName.length > 150) {
            nextErrors.projectName =
                'Project name must not exceed 150 characters';
        } else if (!namePattern.test(formData.projectName)) {
            nextErrors.projectName =
                'Only letters, numbers, spaces, /, _, - and . are allowed';
        }

        if (!formData.description.trim()) {
            nextErrors.description = 'Description is required';
        }
        if (!formData.startDate) {
            nextErrors.startDate = 'Start date is required';
        }
        if (!formData.endDate) {
            nextErrors.endDate = 'End date is required';
        } else if (formData.endDate < formData.startDate) {
            nextErrors.endDate =
                'End date cannot be earlier than start date';
        }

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

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);
            setServerError('');
            await updateProject(projectId, formData);
            navigate('/dashboard');
        } catch (error) {
            setServerError(
                error.message || 'Unable to update the project.'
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
        formData.projectName.trim() !== '' &&
        formData.projectName.length <= 150 &&
        /^[a-zA-Z0-9\s/_\-.]+$/.test(formData.projectName) &&
        formData.description.trim() !== '' &&
        formData.startDate !== '' &&
        formData.endDate >= formData.startDate;

    return (
        <div className="dashboard-page create-project-page">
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
                        <strong>{statsLoading ? '…' : issueCount}</strong>
                        <span>Issues</span>
                    </div>
                </div>

                <nav className="sidebar-navigation">
                    <button
                        className="nav-item"
                        type="button"
                        onClick={() => navigate('/dashboard')}
                    >
                        <span>▣</span>
                        Project Dashboard
                    </button>
                    <button
                        className="nav-item"
                        type="button"
                        onClick={() => navigate('/projects/create')}
                    >
                        <span>＋</span>
                        Create Project
                    </button>
                    <button
                        className="nav-item"
                        type="button"
                        onClick={() => navigate('/issues/create')}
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
                    <span className="page-context">Edit project</span>
                </header>

                <section className="dashboard-content">
                    <div className="create-project-card">
                        <div className="create-project-header">
                            <p className="eyebrow">Project management</p>
                            <h1>Edit Project</h1>
                            <p>{projectId}</p>
                        </div>

                        {loading ? (
                            <div className="dashboard-message">
                                Loading project...
                            </div>
                        ) : !formData ? (
                            <div className="server-error" role="alert">
                                {serverError}
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} noValidate>
                                <div className="form-group">
                                    <label htmlFor="projectName">
                                        Project Name
                                    </label>
                                    <input
                                        id="projectName"
                                        name="projectName"
                                        value={formData.projectName}
                                        onChange={handleChange}
                                        maxLength={150}
                                        disabled={saving}
                                    />
                                    <div className="character-count">
                                        {formData.projectName.length}/150
                                    </div>
                                    {errors.projectName && (
                                        <p className="field-error">
                                            {errors.projectName}
                                        </p>
                                    )}
                                </div>

                                <div className="form-group">
                                    <label htmlFor="projectOwner">
                                        Project Owner
                                    </label>
                                    <input
                                        id="projectOwner"
                                        value={userName}
                                        readOnly
                                        disabled
                                    />
                                </div>

                                <div className="form-group">
                                    <label htmlFor="description">
                                        Description
                                    </label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows="4"
                                        disabled={saving}
                                    />
                                    {errors.description && (
                                        <p className="field-error">
                                            {errors.description}
                                        </p>
                                    )}
                                </div>

                                <div className="date-row">
                                    <div className="form-group">
                                        <label htmlFor="startDate">
                                            Project Start Date
                                        </label>
                                        <input
                                            id="startDate"
                                            name="startDate"
                                            type="date"
                                            value={formData.startDate}
                                            onChange={handleChange}
                                            disabled={saving}
                                        />
                                        {errors.startDate && (
                                            <p className="field-error">
                                                {errors.startDate}
                                            </p>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label htmlFor="endDate">
                                            Project End Date
                                        </label>
                                        <input
                                            id="endDate"
                                            name="endDate"
                                            type="date"
                                            value={formData.endDate}
                                            min={formData.startDate}
                                            onChange={handleChange}
                                            disabled={saving}
                                        />
                                        {errors.endDate && (
                                            <p className="field-error">
                                                {errors.endDate}
                                            </p>
                                        )}
                                    </div>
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
                                        onClick={() => navigate('/dashboard')}
                                        disabled={saving}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="create-button"
                                        disabled={!isFormValid || saving}
                                    >
                                        {saving
                                            ? 'Saving...'
                                            : 'Save Changes'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}

export default EditProject;

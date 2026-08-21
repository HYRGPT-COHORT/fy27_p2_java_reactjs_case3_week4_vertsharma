import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { createProject } from '../services/api';
import { useOwnerStats } from '../hooks/useOwnerStats';

import './ProjectOwnerDashboard.css';
import './CreateProject.css';

function CreateProject() {
    const navigate = useNavigate();

    const storedUser = JSON.parse(
        localStorage.getItem('user') || 'null'
    );

    const userName = storedUser?.name || 'Project Owner';

    const ownerId =
        storedUser?.userId ||
        storedUser?.id ||
        '';

    const { projectCount, issueCount, statsLoading } =
        useOwnerStats(ownerId);

    const [formData, setFormData] = useState({
        projectName: '',
        description: '',
        projectOwner: ownerId,
        startDate: '',
        endDate: '',
    });

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState('');

    const validateForm = () => {
        const newErrors = {};

        const projectNamePattern =
            /^[a-zA-Z0-9\s/_\-.]+$/;

        if (!formData.projectName.trim()) {
            newErrors.projectName =
                'Project name is required';
        } else if (formData.projectName.length > 150) {
            newErrors.projectName =
                'Project name must not exceed 150 characters';
        } else if (
            !projectNamePattern.test(
                formData.projectName
            )
        ) {
            newErrors.projectName =
                'Only letters, numbers, spaces, /, _, - and . are allowed';
        }

        if (!formData.description.trim()) {
            newErrors.description =
                'Description is required';
        }

        if (!formData.projectOwner) {
            newErrors.projectOwner =
                'Project owner is required';
        }

        if (!formData.startDate) {
            newErrors.startDate =
                'Start date is required';
        }

        if (!formData.endDate) {
            newErrors.endDate =
                'End date is required';
        }

        if (
            formData.startDate &&
            formData.endDate &&
            formData.endDate < formData.startDate
        ) {
            newErrors.endDate =
                'End date cannot be earlier than start date';
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: '',
        }));

        setServerError('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        setServerError('');

        try {
            const projectData = {
                projectName: formData.projectName,
                description: formData.description,
                owner: formData.projectOwner,
                startDate: formData.startDate,
                endDate: formData.endDate,
            };

            await createProject(projectData);

            navigate('/dashboard');
        } catch (error) {
            setServerError(
                error.message ||
                    'Unable to create project. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const isFormValid =
        formData.projectName.trim() !== '' &&
        formData.projectName.length <= 150 &&
        /^[a-zA-Z0-9\s/_\-.]+$/.test(
            formData.projectName
        ) &&
        formData.description.trim() !== '' &&
        formData.projectOwner !== '' &&
        formData.startDate !== '' &&
        formData.endDate !== '' &&
        formData.endDate >= formData.startDate;

    const handleLogout = () => {
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <div className="dashboard-page create-project-page">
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
                            {statsLoading
                                ? '…'
                                : projectCount}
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
                        className="nav-item active"
                        type="button"
                    >
                        <span>＋</span>
                        Create Project
                    </button>

                    <button
                        className="nav-item"
                        type="button"
                        onClick={() =>
                            navigate('/issues/create')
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
                    <div className="application-title">
                        Issue Tracking System
                    </div>

                    <span className="page-context">
                        Project setup
                    </span>
                </header>

                <section className="dashboard-content">
                    <div className="create-project-card">
                        <div className="create-project-header">
                            <p className="eyebrow">
                                New workspace item
                            </p>

                            <h1>Create Project</h1>

                            <p>
                                Create a new project for the
                                Issue Tracking System
                            </p>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            noValidate
                        >
                            {/* PROJECT NAME */}

                            <div className="form-group">
                                <label htmlFor="projectName">
                                    Project Name
                                </label>

                                <input
                                    id="projectName"
                                    name="projectName"
                                    type="text"
                                    value={
                                        formData.projectName
                                    }
                                    onChange={handleChange}
                                    maxLength={150}
                                    placeholder="Enter project name"
                                    disabled={loading}
                                />

                                <div className="character-count">
                                    {
                                        formData.projectName
                                            .length
                                    }
                                    /150
                                </div>

                                {errors.projectName && (
                                    <p className="field-error">
                                        {
                                            errors.projectName
                                        }
                                    </p>
                                )}
                            </div>

                            {/* PROJECT OWNER */}

                            <div className="form-group">
                                <label htmlFor="projectOwner">
                                    Project Owner
                                </label>

                                <input
                                    id="projectOwner"
                                    name="projectOwner"
                                    type="text"
                                    value={userName}
                                    readOnly
                                    disabled={loading}
                                />

                                {errors.projectOwner && (
                                    <p className="field-error">
                                        {
                                            errors.projectOwner
                                        }
                                    </p>
                                )}
                            </div>

                            {/* DESCRIPTION */}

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
                                    placeholder="Enter project description"
                                    rows="4"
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

                            {/* DATES */}

                            <div className="date-row">
                                <div className="form-group">
                                    <label htmlFor="startDate">
                                        Project Start Date
                                    </label>

                                    <input
                                        id="startDate"
                                        name="startDate"
                                        type="date"
                                        value={
                                            formData.startDate
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        disabled={loading}
                                    />

                                    {errors.startDate && (
                                        <p className="field-error">
                                            {
                                                errors.startDate
                                            }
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
                                        value={
                                            formData.endDate
                                        }
                                        min={
                                            formData.startDate ||
                                            undefined
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        disabled={loading}
                                    />

                                    {errors.endDate && (
                                        <p className="field-error">
                                            {
                                                errors.endDate
                                            }
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* SERVER ERROR */}

                            {serverError && (
                                <div className="server-error">
                                    {serverError}
                                </div>
                            )}

                            {/* ACTIONS */}

                            <div className="form-actions">
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() =>
                                        navigate('/dashboard')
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
                                        loading
                                    }
                                >
                                    {loading
                                        ? 'Creating...'
                                        : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </section>
            </main>
        </div>
    );
}

export default CreateProject;
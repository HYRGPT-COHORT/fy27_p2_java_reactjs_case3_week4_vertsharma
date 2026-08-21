import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUser } from '../services/api';
import './Signup.css';

export default function Signup() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        profile: '',
        role: '',
    });

    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = 'Name is required';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
        ) {
            newErrors.email = 'Enter a valid email address';
        }

        if (!formData.password.trim()) {
            newErrors.password = 'Password is required';
        } else if (formData.password.length < 6) {
            newErrors.password = 'Password must be at least 6 characters';
        }

        if (!formData.profile.trim()) {
            newErrors.profile = 'Profile image URL is required';
        } else {
            try {
                new URL(formData.profile);
            } catch {
                newErrors.profile = 'Enter a valid profile image URL';
            }
        }

        if (!formData.role) {
            newErrors.role = 'Role is required';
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
        setSuccessMessage('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);
        setServerError('');
        setSuccessMessage('');

        try {
            await createUser(formData);

            setSuccessMessage(
                'Account created successfully. Redirecting to login...'
            );

            setTimeout(() => {
                navigate('/login');
            }, 1000);
        } catch (error) {
            setServerError(error.message);
        } finally {
            setLoading(false);
        }
    };

    const isFormValid =
        formData.name.trim() !== '' &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) &&
        formData.password.length >= 6 &&
        formData.profile.trim() !== '' &&
        (() => {
            try {
                new URL(formData.profile);
                return true;
            } catch {
                return false;
            }
        })() &&
        formData.role !== '';

    return (
        <div className="signup-page">
            <div className="auth-layout">
                <aside className="auth-intro">
                    <div className="brand-mark" aria-hidden="true">IT</div>
                    <p className="eyebrow">Issue Tracking System</p>
                    <h1>Make progress visible.</h1>
                    <p className="intro-copy">
                        Create a focused workspace for planning, assigning, and resolving issues.
                    </p>
                    <div className="intro-note">
                        <span className="status-dot" aria-hidden="true" />
                        <span>Clear ownership. Faster follow-through.</span>
                    </div>
                </aside>

                <main className="signup-card">
                    <div className="signup-header">
                        <p className="eyebrow">Get started</p>
                        <h2>Create your workspace account</h2>
                        <p>Set up your profile and choose how you work.</p>
                    </div>

                    <form onSubmit={handleSubmit} noValidate>
                        <div className="form-group">
                            <label htmlFor="name">Name</label>
                            <input
                                id="name"
                                name="name"
                                type="text"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your name"
                                disabled={loading}
                            />
                            {errors.name && (
                                <p className="field-error">{errors.name}</p>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter your email"
                                disabled={loading}
                            />
                            {errors.email && (
                                <p className="field-error">{errors.email}</p>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                disabled={loading}
                            />
                            {errors.password && (
                                <p className="field-error">{errors.password}</p>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="profile">Profile Image URL</label>
                            <input
                                id="profile"
                                name="profile"
                                type="url"
                                value={formData.profile}
                                onChange={handleChange}
                                placeholder="https://example.com/profile.jpg"
                                disabled={loading}
                            />
                            {errors.profile && (
                                <p className="field-error">{errors.profile}</p>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="role">Role</label>
                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                disabled={loading}
                            >
                                <option value="">Select Role</option>
                                <option value="PROJECT_OWNER">Project Owner</option>
                                <option value="ASSIGNEE">Assignee</option>
                            </select>

                            {errors.role && (
                                <p className="field-error">{errors.role}</p>
                            )}
                        </div>

                        {serverError && (
                            <div className="server-error">
                                {serverError}
                            </div>
                        )}

                        {successMessage && (
                            <div className="success-message">
                                {successMessage}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="signup-button"
                            disabled={!isFormValid || loading}
                        >
                            {loading ? 'Creating Account...' : 'Sign Up'}
                        </button>
                    </form>

                    <div className="login-link">
                        <span>Already have an account?</span>{' '}
                        <Link to="/login">Login</Link>
                    </div>
                </main>
            </div>
        </div>
    );
}


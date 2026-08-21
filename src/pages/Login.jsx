import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getUserById, loginUser } from '../services/api';
import './Login.css';

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: '',
  });

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (
      !/^[^\s@]+@[^\s@]+.[^\s@]+$/.test(formData.email)
    ) {
      newErrors.email = 'Enter a valid email address';
    }

    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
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
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setServerError('');

    try {
      const response = await loginUser(formData);
      const user = await getUserById(response.userId);

      /*
       * Store only the information returned by the backend
       * that the frontend needs for navigation and API calls.
       *
       * Password is deliberately NOT stored.
       */
      localStorage.setItem(
        'user',
        JSON.stringify({
          userId: response.userId,
          name: response.name,
          email: user.email || formData.email,
          profile: user.profile || '',
          role: response.role,
        })
      );

      if (response.role?.toUpperCase() === 'PROJECT_OWNER') {
        navigate('/dashboard');
      } else if (response.role?.toUpperCase() === 'ASSIGNEE') {
        navigate('/assignee/dashboard');
      } else {
        setServerError('Invalid user role.');
      }
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid =
    formData.email.trim() !== '' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email) &&
    formData.password.trim() !== '' &&
    formData.role !== '';

  return (
    <div className="login-page">
      <div className="auth-layout">
        <aside className="auth-intro">
          <div className="brand-mark" aria-hidden="true">IT</div>
          <p className="eyebrow">Issue Tracking System</p>
          <h1>Keep every issue moving.</h1>
          <p className="intro-copy">
            Bring projects, owners, and assignees into one clear workspace.
          </p>
          <div className="intro-note">
            <span className="status-dot" aria-hidden="true" />
            <span>One place for the work that matters.</span>
          </div>
        </aside>

        <main className="login-card">
        <div className="login-header">
          <p className="eyebrow">Welcome back</p>
          <h2>Sign in to your workspace</h2>
          <p>Use your account details to continue.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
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

          <button
            type="submit"
            className="login-button"
            disabled={!isFormValid || loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="signup-link">
          <span>Don't have an account?</span>{' '}
          <Link to="/signup">Sign Up</Link>
        </div>
        </main>
      </div>
    </div>
  );
}

export default Login;

import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getIssuesByAssignee,
  getProjectById,
} from '../services/api';
import './AssigneeDashboard.css';

const STATUS_COLUMNS = [
  { value: 'TO-DO', label: 'To-Do' },
  { value: 'DEVELOPMENT', label: 'Development' },
  { value: 'TESTING', label: 'Testing' },
  { value: 'COMPLETED', label: 'Completed' },
];

function AssigneeDashboard() {
  const navigate = useNavigate();
  const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
  const assignee = {
    name: storedUser?.name || 'Assignee',
    email: storedUser?.email || 'assignee@example.com',
    profile: storedUser?.profile || '',
  };
  const assigneeId = storedUser?.userId || storedUser?.id || '';

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverError, setServerError] = useState('');
  const [searchText, setSearchText] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    let isMounted = true;

    async function loadIssues() {
      if (!assigneeId) {
        setServerError('Unable to find the logged-in user ID.');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setServerError('');

        const response = await getIssuesByAssignee(assigneeId);
        const issueList = Array.isArray(response) ? response : [];
        const enrichedIssues = await Promise.all(
          issueList.map(async (issue) => {
            try {
              const project = await getProjectById(issue.projectId);
              return {
                ...issue,
                projectName: project.projectName,
              };
            } catch {
              return {
                ...issue,
                projectName: issue.projectId,
              };
            }
          })
        );

        if (isMounted) {
          setIssues(enrichedIssues);
        }
      } catch (error) {
        if (isMounted) {
          setServerError(
            error.message || 'Unable to load assigned issues.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadIssues();

    return () => {
      isMounted = false;
    };
  }, [assigneeId]);

  const filteredIssues = useMemo(() => {
    let result = [...issues];

    if (searchText.trim()) {
      const search = searchText.trim().toLowerCase();

      result = result.filter(
        (issue) =>
          issue.summary.toLowerCase().includes(search) ||
          issue.description.toLowerCase().includes(search) ||
          issue.issueId.toLowerCase().includes(search) ||
          issue.projectName.toLowerCase().includes(search)
      );
    }

    if (priorityFilter !== 'ALL') {
      result = result.filter(
        (issue) => issue.priority === priorityFilter
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter(
        (issue) => issue.status === statusFilter
      );
    }

    return result;
  }, [
    issues,
    searchText,
    priorityFilter,
    statusFilter,
  ]);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    navigate('/login');
  };

  const handleIssueClick = (issueId) => {
    navigate(`/assignee/issues/${issueId}`);
  };

  return (
    <div className="assignee-dashboard-page">
      <aside className="assignee-sidebar">
        <div className="assignee-profile">
          {assignee.profile ? (
            <img src={assignee.profile} alt={assignee.name} />
          ) : (
            <div className="assignee-profile-fallback">
              {assignee.name.charAt(0).toUpperCase()}
            </div>
          )}

          <h2>{assignee.name}</h2>

          <p>{assignee.email}</p>

          <span>Assignee</span>
        </div>

        <div className="assignee-summary">
          <div>
            <strong>{issues.length}</strong>
            <span>Assigned Issues</span>
          </div>
        </div>

        <nav className="assignee-navigation">
          <button
            className="assignee-nav-item active"
            onClick={() =>
              navigate('/assignee/dashboard')
            }
          >
            <span>▣</span>
            My Issues
          </button>
        </nav>

        <button
          className="assignee-logout"
          onClick={handleLogout}
        >
          Logout
        </button>
      </aside>

      <main className="assignee-main">
        <header className="assignee-header">
          <div className="assignee-search">
            <input
              type="text"
              placeholder="Search your issues..."
              value={searchText}
              onChange={(event) =>
                setSearchText(event.target.value)
              }
            />

            <span>⌕</span>
          </div>

          <div className="assignee-title">
            Issue Tracking System
          </div>
        </header>

        <section className="assignee-content">
          <div className="assignee-page-heading">
            <div>
              <span>ASSIGNEE</span>
              <h1>MY ISSUES</h1>
            </div>

            <div className="issue-total">
              {filteredIssues.length} issue
              {filteredIssues.length !== 1 ? 's' : ''}
            </div>
          </div>

          <section className="assignee-filters">
            <div className="filter-group">
              <label htmlFor="assignee-priority">
                Priority
              </label>

              <select
                id="assignee-priority"
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(event.target.value)
                }
              >
                <option value="ALL">All Priorities</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="assignee-status">
                Status
              </label>

              <select
                id="assignee-status"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value)
                }
              >
                <option value="ALL">All Statuses</option>

                {STATUS_COLUMNS.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {loading ? (
            <div className="assignee-empty-state">
              <h2>Loading Issues</h2>
              <p>Please wait while assigned issues are loaded.</p>
            </div>
          ) : serverError ? (
            <div className="assignee-empty-state">
              <h2>Unable to Load Issues</h2>
              <p>{serverError}</p>
            </div>
          ) : filteredIssues.length === 0 ? (
            <div className="assignee-empty-state">
              <div className="empty-icon">✓</div>

              <h2>No Issues Found</h2>

              <p>
                There are no issues matching your current
                filters.
              </p>

              <button
                onClick={() => {
                  setSearchText('');
                  setPriorityFilter('ALL');
                  setStatusFilter('ALL');
                }}
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <section className="assignee-board">
              {STATUS_COLUMNS.map((status) => {
                const columnIssues = filteredIssues.filter(
                  (issue) => issue.status === status.value
                );

                return (
                  <div
                    className="assignee-column"
                    key={status.value}
                  >
                    <div className="assignee-column-header">
                      <h2>{status.label}</h2>

                      <span>{columnIssues.length}</span>
                    </div>

                    <div className="assignee-issue-list">
                      {columnIssues.length === 0 ? (
                        <p className="assignee-no-column-issues">
                          No issues
                        </p>
                      ) : (
                        columnIssues.map((issue) => (
                          <article
                            className="assignee-issue-card"
                            key={issue.issueId}
                            onClick={() =>
                              handleIssueClick(
                                issue.issueId
                              )
                            }
                          >
                            <div className="assignee-card-top">
                              <span>
                                {issue.issueId}
                              </span>

                              <span
                                className={`assignee-priority ${issue.priority.toLowerCase()}`}
                              >
                                {issue.priority}
                              </span>
                            </div>

                            <h3>{issue.summary}</h3>

                            <p>
                              {issue.description}
                            </p>

                            <div className="assignee-card-project">
                              {issue.projectName}
                            </div>

                            <div className="assignee-card-footer">
                              <span>
                                {issue.type}
                              </span>

                              <span>
                                {issue.storyPoint} SP
                              </span>

                              <span>
                                {issue.createdDate}
                              </span>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </section>
      </main>
    </div>
  );
}

export default AssigneeDashboard;

import { useEffect, useState } from 'react';
import {
    getIssuesByOwner,
    getProjectsByOwner,
} from '../services/api';

function asArray(response) {
    return Array.isArray(response) ? response : [];
}

export function useOwnerStats(ownerId) {
    const [projectCount, setProjectCount] = useState(0);
    const [issueCount, setIssueCount] = useState(0);
    const [statsLoading, setStatsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        async function loadStats() {
            if (!ownerId) {
                setStatsLoading(false);
                return;
            }

            try {
                setStatsLoading(true);
                const [projects, issues] = await Promise.all([
                    getProjectsByOwner(ownerId),
                    getIssuesByOwner(ownerId),
                ]);

                if (isMounted) {
                    setProjectCount(asArray(projects).length);
                    setIssueCount(asArray(issues).length);
                }
            } catch {
                if (isMounted) {
                    setProjectCount(0);
                    setIssueCount(0);
                }
            } finally {
                if (isMounted) {
                    setStatsLoading(false);
                }
            }
        }

        loadStats();

        return () => {
            isMounted = false;
        };
    }, [ownerId]);

    return { projectCount, issueCount, statsLoading };
}

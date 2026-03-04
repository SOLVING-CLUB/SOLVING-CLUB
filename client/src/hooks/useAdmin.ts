import { useQuery } from 'convex/react';
import { anyApi } from 'convex/server';

export function useAdmin() {
	const isAdminQuery = useQuery(anyApi.profiles.isAdmin as any);
	return {
		isAdmin: Boolean(isAdminQuery),
		loading: isAdminQuery === undefined,
	};
}

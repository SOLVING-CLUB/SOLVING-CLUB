import { useQuery } from 'convex/react';
import { anyApi } from 'convex/server';

export function usePermissions() {
	const permissions = useQuery(anyApi.profiles.getMyPermissions as any) as string[] | undefined;

	const hasPermission = (key: string): boolean => {
		if (!permissions) return false;
		return permissions.includes(key);
	};

	const hasAnyPermission = (...keys: string[]): boolean => {
		if (!permissions) return false;
		return keys.some((key) => permissions.includes(key));
	};

	return {
		permissions: permissions ?? [],
		loading: permissions === undefined,
		hasPermission,
		hasAnyPermission,
	};
}

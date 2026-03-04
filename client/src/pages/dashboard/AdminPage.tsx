import { useEffect, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/lib/toast";
import type { PermissionKey } from "@/lib/access/permissions";

type AdminUserRow = {
	id: string;
	full_name: string | null;
	email: string | null;
	is_admin: boolean | null;
};

type RoleRow = { id: string; name: string; scope: "global" | "project" };
type BundleRow = { id: string; name: string; scope: "global" | "project" };
type PermissionRow = {
	id: string;
	key: PermissionKey;
	scope: "global" | "project";
	module: string | null;
	description: string | null;
};
type ProjectRow = { id: string; name: string };
type UserRoleRow = { user_id: string; role_id: string; project_id: string | null };
type UserPermissionRow = { user_id: string; permission_id: string; project_id: string | null };
type RoleBundleRow = { role_id: string; bundle_id: string };

function formatPermissionLabel(key: string) {
	return key
		.replace(/[_]/g, " ")
		.replace(/[.]/g, " ")
		.replace(/\b\w/g, (m) => m.toUpperCase());
}

export default function AdminPage() {
	const { hasPermission, loading } = usePermissions();
	const convexProfiles = useQuery(anyApi.profiles.getAllProfiles as any) as any[] | undefined;
	const setUserRoleMutation = useMutation(anyApi.profiles.setUserRole as any);
	const [rows, setRows] = useState<AdminUserRow[]>([]);
	const [roles] = useState<RoleRow[]>([]);
	const [bundles] = useState<BundleRow[]>([]);
	const [permissions] = useState<PermissionRow[]>([]);
	const [projects] = useState<ProjectRow[]>([]);
	const [userRoles] = useState<UserRoleRow[]>([]);
	const [userPermissions] = useState<UserPermissionRow[]>([]);
	const [roleBundles] = useState<RoleBundleRow[]>([]);
	const [busy, setBusy] = useState(false);
	const [assignGlobalRole, setAssignGlobalRole] = useState({
		userId: "",
		roleId: "",
	});
	const [assignProjectRole, setAssignProjectRole] = useState({
		userId: "",
		roleId: "",
		projectId: "",
	});
	const [assignPermission, setAssignPermission] = useState({
		userId: "",
		permissionId: "",
		projectId: "",
		scope: "global" as "global" | "project",
	});
	const [assignBundleToRole, setAssignBundleToRole] = useState({
		roleId: "",
		bundleId: "",
	});
	const [addUserEmail, setAddUserEmail] = useState("");
	const [addUserIsAdmin, setAddUserIsAdmin] = useState(false);
	const [addUserPermissions] = useState<Set<PermissionKey>>(new Set());
	const [editingUserId, setEditingUserId] = useState<string | null>(null);
	const [editingPermissions, setEditingPermissions] = useState<Set<PermissionKey>>(new Set());
	const canAccess = hasPermission("admin.access");
	const canManage = hasPermission("admin.manage_access");

	useEffect(() => {
		if (convexProfiles !== undefined) {
			setRows(convexProfiles.map((p: any) => ({
				id: p._id,
				full_name: p.full_name ?? null,
				email: p.email ?? null,
				is_admin: p.is_admin ?? false,
			})));
		}
	}, [convexProfiles]);

	async function toggleAdmin(userId: string, next: boolean) {
		setBusy(true);
		try {
			// Find the profile to get user_id
			const profile = convexProfiles?.find((p: any) => p._id === userId);
			if (!profile) {
				toast.error("Profile not found");
				setBusy(false);
				return;
			}
			await setUserRoleMutation({
				user_id: profile.user_id,
				role: next ? "admin" : "member",
				is_admin: next,
			} as any);
			setRows((prev) =>
				prev.map((row) => (row.id === userId ? { ...row, is_admin: next } : row))
			);
			toast.success("Admin access updated");
		} catch (err: any) {
			console.error("Failed to update admin:", err);
			toast.error("Failed to update admin access");
		}
		setBusy(false);
	}

	if (loading) {
		return <div className="p-6">Loading...</div>;
	}

	if (!canAccess) {
		return (
			<div className="p-6">
				<Card>
					<CardHeader>
						<CardTitle>Admin Access Required</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="text-sm text-muted-foreground">
							You do not have permission to view this page.
						</p>
					</CardContent>
				</Card>
			</div>
		);
	}

	const roleOptions = roles.map((r) => ({ label: r.name, value: r.id, scope: r.scope }));
	const bundleOptions = bundles.map((b) => ({ label: b.name, value: b.id, scope: b.scope }));
	const hiddenModules = new Set(["documents", "quotations", "calendar"]);
	const visiblePermissions = permissions.filter((p) => !hiddenModules.has(p.module ?? ""));
	const permissionOptions = visiblePermissions.map((p) => ({ label: p.key, value: p.id, scope: p.scope }));
	const userOptions = rows.map((r) => ({ label: r.full_name || r.email || r.id, value: r.id }));

	const globalRoles = roleOptions.filter((r) => r.scope === "global");
	const projectRoles = roleOptions.filter((r) => r.scope === "project");
	const globalBundles = bundleOptions.filter((b) => b.scope === "global");
	const projectBundles = bundleOptions.filter((b) => b.scope === "project");
	const globalPermissions = permissionOptions.filter((p) => p.scope === "global");
	const projectPermissions = permissionOptions.filter((p) => p.scope === "project");

	const projectOptions = projects.map((p) => ({ label: p.name, value: p.id }));

	function findUserLabel(id: string) {
		return userOptions.find((u) => u.value === id)?.label ?? id;
	}
	function findRoleLabel(id: string) {
		return roleOptions.find((r) => r.value === id)?.label ?? id;
	}
	function findPermLabel(id: string) {
		return permissionOptions.find((p) => p.value === id)?.label ?? id;
	}
	function findBundleLabel(id: string) {
		return bundleOptions.find((b) => b.value === id)?.label ?? id;
	}
	function findProjectLabel(id: string | null) {
		if (!id) return "Global";
		return projectOptions.find((p) => p.value === id)?.label ?? id;
	}

	function userGlobalPermissions(userId: string) {
		const ids = userPermissions
			.filter((p) => p.user_id === userId && p.project_id == null)
			.map((p) => p.permission_id);
		const keys = visiblePermissions
			.filter((p) => ids.includes(p.id))
			.map((p) => p.key);
		return new Set(keys);
	}

	const globalPermissionRows = visiblePermissions.filter((p) => p.scope === "global");
	const permissionsByModule = globalPermissionRows.reduce<Record<string, PermissionRow[]>>((acc, perm) => {
		const moduleKey = perm.module ?? "general";
		if (!acc[moduleKey]) acc[moduleKey] = [];
		acc[moduleKey].push(perm);
		return acc;
	}, {});

	function toggleModulePermissions(
		current: Set<PermissionKey>,
		moduleKey: string,
		enable: boolean
	) {
		const next = new Set(current);
		const modulePerms = permissionsByModule[moduleKey] ?? [];
		modulePerms.forEach((perm) => {
			if (enable) next.add(perm.key);
			else next.delete(perm.key);
		});
		return next;
	}

	function userModules(userId: string, activePermissions?: Set<PermissionKey>) {
		const userPerms = activePermissions ?? userGlobalPermissions(userId);
		const modules = Object.keys(permissionsByModule).filter((moduleKey) =>
			(permissionsByModule[moduleKey] ?? []).some((perm) => userPerms.has(perm.key))
		);
		return modules;
	}

	async function onAddUser() {
		if (!addUserEmail.trim()) {
			toast.error("Email is required");
			return;
		}
		setBusy(true);
		// Find profile by email from convexProfiles
		const profile = convexProfiles?.find((p: any) => p.email === addUserEmail.trim());
		if (!profile) {
			toast.error("User not found in profiles");
			setBusy(false);
			return;
		}

		if (addUserIsAdmin) {
			try {
				await setUserRoleMutation({
					user_id: profile.user_id,
					role: "admin",
					is_admin: true,
				} as any);
			} catch (err: any) {
				toast.error("Failed to update admin status");
				setBusy(false);
				return;
			}
		}

		setAddUserEmail("");
		setAddUserIsAdmin(false);
		toast.success("User access updated");
		setBusy(false);
	}

	async function onSaveUserPermissions(userId: string) {
		setBusy(true);
		// With Convex, permissions are role-based. Map the editing permissions to appropriate role.
		const profile = convexProfiles?.find((p: any) => p._id === userId);
		if (!profile) {
			toast.error("Profile not found");
			setBusy(false);
			return;
		}
		// If admin permissions are set, grant admin role; otherwise member
		const hasAdminPerm = editingPermissions.has("admin.access" as PermissionKey);
		try {
			await setUserRoleMutation({
				user_id: profile.user_id,
				role: hasAdminPerm ? "admin" : "member",
				is_admin: hasAdminPerm,
			} as any);
		} catch (err: any) {
			toast.error("Failed to save permissions");
			setBusy(false);
			return;
		}
		setEditingUserId(null);
		setEditingPermissions(new Set());
		toast.success("Permissions saved");
		setBusy(false);
	}

	return (
		<div className="p-6">
			<Card>
				<CardHeader>
					<CardTitle>Add User</CardTitle>
				</CardHeader>
				<CardContent>
					{!canManage && (
						<p className="mb-3 text-sm text-muted-foreground">
							You need the <code>admin.manage_access</code> permission to edit access.
						</p>
					)}
					<div className="space-y-4">
						<div>
							<label className="text-sm font-medium">Email</label>
							<Input
								value={addUserEmail}
								onChange={(e) => setAddUserEmail(e.target.value)}
								placeholder="user@example.com"
								disabled={!canManage}
							/>
						</div>
						<div className="flex items-center gap-2">
							<Checkbox
								checked={addUserIsAdmin}
								onCheckedChange={(v) => setAddUserIsAdmin(Boolean(v))}
								disabled={!canManage}
							/>
							<span className="text-sm">Admin</span>
						</div>
						<div>
							<div className="text-sm font-medium mb-2">Module Access</div>
							<div className="flex flex-wrap gap-2">
								{Object.keys(permissionsByModule).map((moduleKey) => {
									const modulePerms = permissionsByModule[moduleKey] ?? [];
									const enabledCount = modulePerms.filter((perm) =>
										addUserPermissions.has(perm.key)
									).length;
									const fullyEnabled = enabledCount === modulePerms.length && modulePerms.length > 0;
									return (
										<label
											key={moduleKey}
											className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm"
										>
											<Checkbox
												checked={fullyEnabled}
												onCheckedChange={(_v) => {
													// Note: permission assignment is now role-based in Convex
												}}
												disabled={!canManage}
											/>
											{formatPermissionLabel(moduleKey)} ({enabledCount}/{modulePerms.length})
										</label>
									);
								})}
							</div>
						</div>
						<Button disabled={!canManage || busy} onClick={onAddUser}>
							Add User
						</Button>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Admin Access Management</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="space-y-3">
						{rows.length === 0 ? (
							<p className="text-sm text-muted-foreground">No users found.</p>
						) : (
							rows.map((row) => (
								<div
									key={row.id}
									className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
								>
									<div className="min-w-[220px]">
										<div className="font-medium">
											{row.full_name || "Unnamed User"}
										</div>
										<div className="text-xs text-muted-foreground">
											{row.email || row.id}
										</div>
										<div className="mt-2 text-xs text-muted-foreground">
											Admin Status: {row.is_admin ? "Admin" : "User"}
										</div>
									</div>
									<Button
										variant={row.is_admin ? "outline" : "default"}
										disabled={!canManage || busy}
										onClick={() => toggleAdmin(row.id, !row.is_admin)}
									>
										{row.is_admin ? "Revoke Admin" : "Make Admin"}
									</Button>

									<div className="w-full border-t pt-3">
										<div className="flex items-center gap-3 text-sm">
											<span className="font-medium">Feature Access</span>
											{editingUserId === row.id ? (
												<>
													<Button
														variant="outline"
														size="sm"
														disabled={busy}
														onClick={() => {
															setEditingUserId(null);
															setEditingPermissions(new Set());
														}}
													>
														Cancel
													</Button>
													<Button
														size="sm"
														disabled={busy}
														onClick={() => onSaveUserPermissions(row.id)}
													>
														Save
													</Button>
												</>
											) : (
												<Button
													size="sm"
													variant="outline"
													disabled={!canManage}
													onClick={() => {
														setEditingUserId(row.id);
														setEditingPermissions(userGlobalPermissions(row.id));
													}}
												>
													Edit
												</Button>
											)}
										</div>
										<div className="mt-3 flex flex-wrap gap-2 text-xs">
											{userModules(
												row.id,
												editingUserId === row.id ? editingPermissions : undefined
											).length === 0 ? (
												<span className="text-muted-foreground">No modules enabled</span>
											) : (
												userModules(
													row.id,
													editingUserId === row.id ? editingPermissions : undefined
												).map((moduleKey) => (
													<span
														key={`${row.id}-${moduleKey}`}
														className="rounded-full border px-2 py-1 text-xs"
													>
														{formatPermissionLabel(moduleKey)}
													</span>
												))
											)}
										</div>
										<div className="mt-2 flex flex-wrap gap-2">
											{globalPermissions.map((perm) => {
												const key = perm.label as PermissionKey;
												const active = editingUserId === row.id
													? editingPermissions.has(key)
													: userGlobalPermissions(row.id).has(key);
												return (
													<label
														key={`${row.id}-${perm.value}`}
														className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${active ? "bg-accent" : "bg-background"
															}`}
													>
														{editingUserId === row.id ? (
															<Checkbox
																checked={active}
																onCheckedChange={(v) => {
																	setEditingPermissions((prev) => {
																		const next = new Set(prev);
																		if (v) next.add(key);
																		else next.delete(key);
																		return next;
																	});
																}}
															/>
														) : (
															<span className="inline-block h-3 w-3 rounded-sm border" />
														)}
														{formatPermissionLabel(perm.label)}
													</label>
												);
											})}
										</div>
									</div>
								</div>
							))
						)}
					</div>
				</CardContent>
			</Card>

			<Card className="mt-6">
				<CardHeader>
					<CardTitle>Access Templates &amp; Custom Grants</CardTitle>
				</CardHeader>
				<CardContent>
					{!canManage && (
						<p className="text-sm text-muted-foreground">
							You need the <code>admin.manage_access</code> permission to edit roles and permissions.
						</p>
					)}
					<div className="space-y-6">
						<div className="grid gap-4 md:grid-cols-2">
							<div className="space-y-2">
								<div className="font-medium">Assign Global Role</div>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignGlobalRole.userId}
									disabled={!canManage}
									onChange={(e) => setAssignGlobalRole((s) => ({ ...s, userId: e.target.value }))}
								>
									<option value="">Select user</option>
									{userOptions.map((u) => (
										<option key={u.value} value={u.value}>{u.label}</option>
									))}
								</select>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignGlobalRole.roleId}
									disabled={!canManage}
									onChange={(e) => setAssignGlobalRole((s) => ({ ...s, roleId: e.target.value }))}
								>
									<option value="">Select role</option>
									{globalRoles.map((r) => (
										<option key={r.value} value={r.value}>{r.label}</option>
									))}
								</select>
								<Button
									disabled={busy || !assignGlobalRole.userId || !assignGlobalRole.roleId}
									onClick={async () => {
										const profile = convexProfiles?.find((p: any) => p._id === assignGlobalRole.userId);
										if (!profile) return;
										setBusy(true);
										try {
											await setUserRoleMutation({ user_id: profile.user_id, role: assignGlobalRole.roleId } as any);
											toast.success("Role assigned");
										} catch { toast.error("Failed to assign role"); }
										setBusy(false);
									}}
								>
									Assign Role
								</Button>
							</div>

							<div className="space-y-2">
								<div className="font-medium">Assign Project Role</div>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignProjectRole.projectId}
									disabled={!canManage}
									onChange={(e) => setAssignProjectRole((s) => ({ ...s, projectId: e.target.value }))}
								>
									<option value="">Select project</option>
									{projectOptions.map((p) => (
										<option key={p.value} value={p.value}>{p.label}</option>
									))}
								</select>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignProjectRole.userId}
									disabled={!canManage}
									onChange={(e) => setAssignProjectRole((s) => ({ ...s, userId: e.target.value }))}
								>
									<option value="">Select user</option>
									{userOptions.map((u) => (
										<option key={u.value} value={u.value}>{u.label}</option>
									))}
								</select>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignProjectRole.roleId}
									disabled={!canManage}
									onChange={(e) => setAssignProjectRole((s) => ({ ...s, roleId: e.target.value }))}
								>
									<option value="">Select role</option>
									{projectRoles.map((r) => (
										<option key={r.value} value={r.value}>{r.label}</option>
									))}
								</select>
								<Button
									disabled={busy || !assignProjectRole.userId || !assignProjectRole.roleId || !assignProjectRole.projectId}
									onClick={() => toast.error("Project-level role assignment not yet implemented in Convex")}
								>
									Assign Role
								</Button>
							</div>
						</div>

						<div className="grid gap-4 md:grid-cols-2">
							<div className="space-y-2">
								<div className="font-medium">Custom Permission</div>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignPermission.scope}
									disabled={!canManage}
									onChange={(e) =>
										setAssignPermission((s) => ({ ...s, scope: e.target.value as "global" | "project" }))
									}
								>
									<option value="global">Global</option>
									<option value="project">Project</option>
								</select>
								{assignPermission.scope === "project" && (
									<select
										className="w-full rounded-md border px-3 py-2 text-sm"
										value={assignPermission.projectId}
										disabled={!canManage}
										onChange={(e) => setAssignPermission((s) => ({ ...s, projectId: e.target.value }))}
									>
										<option value="">Select project</option>
										{projectOptions.map((p) => (
											<option key={p.value} value={p.value}>{p.label}</option>
										))}
									</select>
								)}
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignPermission.userId}
									disabled={!canManage}
									onChange={(e) => setAssignPermission((s) => ({ ...s, userId: e.target.value }))}
								>
									<option value="">Select user</option>
									{userOptions.map((u) => (
										<option key={u.value} value={u.value}>{u.label}</option>
									))}
								</select>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignPermission.permissionId}
									disabled={!canManage}
									onChange={(e) => setAssignPermission((s) => ({ ...s, permissionId: e.target.value }))}
								>
									<option value="">Select permission</option>
									{(assignPermission.scope === "global" ? globalPermissions : projectPermissions).map((p) => (
										<option key={p.value} value={p.value}>{p.label}</option>
									))}
								</select>
								<Button
									disabled={
										busy ||
										!assignPermission.userId ||
										!assignPermission.permissionId ||
										(assignPermission.scope === "project" && !assignPermission.projectId)
									}
									onClick={() => toast.error("Custom permission assignment not yet implemented in Convex")}
								>
									Assign Permission
								</Button>
							</div>

							<div className="space-y-2">
								<div className="font-medium">Attach Bundle to Role</div>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignBundleToRole.roleId}
									disabled={!canManage}
									onChange={(e) => setAssignBundleToRole((s) => ({ ...s, roleId: e.target.value }))}
								>
									<option value="">Select role</option>
									{roleOptions.map((r) => (
										<option key={r.value} value={r.value}>{r.label}</option>
									))}
								</select>
								<select
									className="w-full rounded-md border px-3 py-2 text-sm"
									value={assignBundleToRole.bundleId}
									disabled={!canManage}
									onChange={(e) => setAssignBundleToRole((s) => ({ ...s, bundleId: e.target.value }))}
								>
									<option value="">Select bundle</option>
									{[...globalBundles, ...projectBundles].map((b) => (
										<option key={b.value} value={b.value}>{b.label}</option>
									))}
								</select>
								<Button
									disabled={busy || !assignBundleToRole.roleId || !assignBundleToRole.bundleId}
									onClick={() => toast.error("Bundle attachment not yet implemented in Convex")}
								>
									Attach Bundle
								</Button>
							</div>
						</div>

						<div className="grid gap-4 md:grid-cols-2">
							<div>
								<div className="font-medium mb-2">Current Role Assignments</div>
								<ul className="text-sm space-y-1">
									{userRoles.map((r, idx) => (
										<li key={`${r.user_id}-${r.role_id}-${r.project_id}-${idx}`}>
											{findUserLabel(r.user_id)} → {findRoleLabel(r.role_id)} ({findProjectLabel(r.project_id)})
										</li>
									))}
								</ul>
							</div>
							<div>
								<div className="font-medium mb-2">Current Custom Permissions</div>
								<ul className="text-sm space-y-1">
									{userPermissions.map((p, idx) => (
										<li key={`${p.user_id}-${p.permission_id}-${p.project_id}-${idx}`}>
											{findUserLabel(p.user_id)} → {findPermLabel(p.permission_id)} ({findProjectLabel(p.project_id)})
										</li>
									))}
								</ul>
							</div>
						</div>

						<div>
							<div className="font-medium mb-2">Role Bundle Attachments</div>
							<ul className="text-sm space-y-1">
								{roleBundles.map((rb, idx) => (
									<li key={`${rb.role_id}-${rb.bundle_id}-${idx}`}>
										{findRoleLabel(rb.role_id)} → {findBundleLabel(rb.bundle_id)}
									</li>
								))}
							</ul>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}


import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "convex/react";
import { anyApi } from "convex/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
	Settings,
	UserPlus,
	Trash2,
	Save,
	ArrowLeft,
} from "lucide-react";
import { Link } from "wouter";
import { useParams } from "wouter";

export default function ProjectSettingsPage() {
	const params = useParams();
	const projectId = params.id as string;

	// Convex queries
	const projectData = useQuery(anyApi.projects.getProjectById as any, { id: projectId }) as any;
	const membersRaw = useQuery(anyApi.projects.getProjectMembers as any, projectId ? { project_id: projectId as any } : "skip") as any[] | undefined;
	const allProfilesRaw = useQuery(anyApi.profiles.getAllProfiles as any) as any[] | undefined;

	// Convex mutations
	const updateProjectMutation = useMutation(anyApi.projects.updateProject as any);
	const deleteProjectMutation = useMutation(anyApi.projects.deleteProject as any);
	const addMemberMutation = useMutation(anyApi.projects.addProjectMember as any);
	const removeMemberMutation = useMutation(anyApi.projects.removeProjectMember as any);

	const [loading, setLoading] = useState(false);
	const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
	const [inviteEmail, setInviteEmail] = useState("");
	const [selectedInviteUserId, setSelectedInviteUserId] = useState("");
	const [inviteSearch, setInviteSearch] = useState("");

	type ProjectStatus = 'planning' | 'active' | 'completed' | 'on-hold';
	type ProjectSettings = {
		name: string;
		description: string;
		status: ProjectStatus;
		client_name?: string;
		client_email?: string;
		client_company?: string;
		client_phone?: string;
		client_notes?: string;
	};

	const [projectSettings, setProjectSettings] = useState<ProjectSettings>({
		name: "",
		description: "",
		status: "planning",
		client_name: "",
		client_email: "",
		client_company: "",
		client_phone: "",
		client_notes: "",
	});

	// Sync form when project data loads
	useEffect(() => {
		if (projectData) {
			setProjectSettings({
				name: projectData.name ?? "",
				description: projectData.description ?? "",
				status: (projectData.status as ProjectStatus) ?? "planning",
				client_name: projectData.client_name ?? "",
				client_email: projectData.client_email ?? "",
				client_company: projectData.client_company ?? "",
				client_phone: projectData.client_phone ?? "",
				client_notes: projectData.client_notes ?? "",
			});
		}
	}, [projectData]);

	useEffect(() => {
		if (isInviteDialogOpen) {
			setInviteSearch("");
			setSelectedInviteUserId("");
		}
	}, [isInviteDialogOpen]);

	// Adapt members
	const memberIds = new Set((membersRaw ?? []).map((m: any) => m.user_id));
	const members = (membersRaw ?? []).map((m: any) => ({
		id: m._id,
		user_id: m.user_id,
		role: m.role as 'owner' | 'admin' | 'member',
		joined_at: m.created_at,
		user: {
			full_name: m.profile?.full_name,
			avatar_url: m.profile?.avatar_url,
			email: m.profile?.email,
		},
	}));

	// Invite candidates — all profiles not yet in project
	const inviteCandidates = (allProfilesRaw ?? [])
		.filter((p: any) => !memberIds.has(p.user_id))
		.map((p: any) => ({ id: p.user_id, full_name: p.full_name ?? "", email: p.email ?? "" }));

	async function updateProject() {
		if (!projectSettings.name.trim()) {
			toast.error("Project name is required");
			return;
		}
		setLoading(true);
		try {
			await updateProjectMutation({
				id: projectId as any,
				name: projectSettings.name,
				description: projectSettings.description,
				status: projectSettings.status,
				client_name: projectSettings.client_name || undefined,
				client_email: projectSettings.client_email || undefined,
				client_company: projectSettings.client_company || undefined,
				client_phone: projectSettings.client_phone || undefined,
				client_notes: projectSettings.client_notes || undefined,
			} as any);
			toast.success("Project updated successfully");
		} catch (err: any) {
			toast.error("Failed to update project");
		} finally {
			setLoading(false);
		}
	}

	async function inviteMember() {
		if (!inviteEmail.trim()) {
			toast.error("Email is required");
			return;
		}
		setLoading(true);
		const profile = (allProfilesRaw ?? []).find((p: any) => p.email === inviteEmail.trim());
		if (!profile) {
			toast.error("User not found with this email");
			setLoading(false);
			return;
		}
		try {
			await addMemberMutation({
				project_id: projectId as any,
				user_id: profile.user_id,
				role: "member",
			} as any);
			toast.success("Member invited successfully");
			setInviteEmail("");
			setIsInviteDialogOpen(false);
		} catch (err: any) {
			toast.error("Failed to invite member");
		} finally {
			setLoading(false);
		}
	}

	async function inviteExistingUser() {
		if (!selectedInviteUserId) {
			toast.error("Please select a user to add");
			return;
		}
		setLoading(true);
		try {
			await addMemberMutation({
				project_id: projectId as any,
				user_id: selectedInviteUserId,
				role: "member",
			} as any);
			toast.success("Member added successfully");
			setIsInviteDialogOpen(false);
			setSelectedInviteUserId("");
			setInviteSearch("");
		} catch (err: any) {
			toast.error("Failed to add member");
		} finally {
			setLoading(false);
		}
	}

	async function removeMember(memberId: string, userId: string) {
		if (!confirm("Are you sure you want to remove this member?")) return;
		setLoading(true);
		try {
			await removeMemberMutation({ project_id: projectId as any, user_id: userId } as any);
			toast.success("Member removed successfully");
		} catch (err: any) {
			toast.error("Failed to remove member");
		} finally {
			setLoading(false);
		}
	}

	async function deleteProject() {
		if (!confirm("Are you sure you want to delete this project? This action cannot be undone.")) return;
		setLoading(true);
		try {
			await deleteProjectMutation({ id: projectId as any } as any);
			toast.success("Project deleted successfully");
			window.location.href = "/dashboard/projects";
		} catch (err: any) {
			toast.error("Failed to delete project");
			setLoading(false);
		}
	}

	if (projectData === undefined) {
		return (
			<div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
				<Card>
					<CardContent className="p-12 text-center">
						<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
						<p className="mt-4 text-muted-foreground">Loading project settings...</p>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (!projectData) {
		return (
			<div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
				<Card>
					<CardContent className="p-12 text-center">
						<Settings className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
						<h3 className="text-lg font-semibold mb-2">Project not found</h3>
						<p className="text-muted-foreground mb-4">The project you&apos;re looking for doesn&apos;t exist or you don&apos;t have access to it.</p>
						<Link href="/dashboard/projects">
							<Button>Back to Projects</Button>
						</Link>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
			{/* Header */}
			<Card className="mb-6">
				<CardHeader className="pb-4">
					<div className="flex items-center gap-3">
						<Link href={`/dashboard/projects/${projectId}`}>
							<Button variant="outline" size="sm">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Project
							</Button>
						</Link>
						<div>
							<CardTitle className="flex items-center gap-2 text-2xl">
								<Settings className="h-6 w-6" />
								Project Settings
							</CardTitle>
							<CardDescription>Manage your project settings and team members.</CardDescription>
						</div>
					</div>
				</CardHeader>
			</Card>

			<div className="grid gap-6 lg:grid-cols-2">
				{/* Project Settings */}
				<Card>
					<CardHeader className="pb-4">
						<CardTitle className="text-lg">Project Information</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="project-name">Project Name</Label>
							<Input
								id="project-name"
								value={projectSettings.name}
								onChange={(e) => setProjectSettings(prev => ({ ...prev, name: e.target.value }))}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="project-description">Description</Label>
							<Textarea
								id="project-description"
								value={projectSettings.description}
								onChange={(e) => setProjectSettings(prev => ({ ...prev, description: e.target.value }))}
								rows={4}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="project-status">Status</Label>
							<select
								id="project-status"
								className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
								value={projectSettings.status}
								onChange={(e) => setProjectSettings(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
							>
								<option value="planning">Planning</option>
								<option value="active">Active</option>
								<option value="completed">Completed</option>
								<option value="on-hold">On Hold</option>
							</select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="client-name">Client Name</Label>
							<Input
								id="client-name"
								value={projectSettings.client_name}
								onChange={(e) => setProjectSettings(prev => ({ ...prev, client_name: e.target.value }))}
								placeholder="Client name (optional)"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="client-company">Client Company</Label>
							<Input
								id="client-company"
								value={projectSettings.client_company}
								onChange={(e) => setProjectSettings(prev => ({ ...prev, client_company: e.target.value }))}
								placeholder="Company (optional)"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="client-email">Client Email</Label>
							<Input
								id="client-email"
								type="email"
								value={projectSettings.client_email}
								onChange={(e) => setProjectSettings(prev => ({ ...prev, client_email: e.target.value }))}
								placeholder="email@example.com (optional)"
							/>
						</div>
						<Button onClick={updateProject} disabled={loading} className="w-full">
							<Save className="h-4 w-4 mr-2" />
							{loading ? "Saving..." : "Save Changes"}
						</Button>
					</CardContent>
				</Card>

				{/* Team Management */}
				<Card>
					<CardHeader className="pb-4">
						<div className="flex items-center justify-between">
							<CardTitle className="text-lg">Team Members</CardTitle>
							<Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
								<DialogTrigger asChild>
									<Button size="sm">
										<UserPlus className="h-4 w-4 mr-2" />
										Invite Member
									</Button>
								</DialogTrigger>
								<DialogContent className="sm:max-w-md">
									<DialogHeader>
										<DialogTitle>Invite Team Member</DialogTitle>
										<DialogDescription>
											Invite a new member by email, or add an existing Solving Club member.
										</DialogDescription>
									</DialogHeader>
									<div className="space-y-4">
										<div className="space-y-2">
											<Label htmlFor="invite-email">Email Address</Label>
											<Input
												id="invite-email"
												type="email"
												placeholder="member@example.com"
												value={inviteEmail}
												onChange={(e) => setInviteEmail(e.target.value)}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="invite-search">Or add existing member</Label>
											<Input
												id="invite-search"
												placeholder="Search by name or email"
												value={inviteSearch}
												onChange={(e) => setInviteSearch(e.target.value)}
											/>
											<select
												className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
												value={selectedInviteUserId}
												onChange={(e) => setSelectedInviteUserId(e.target.value)}
											>
												<option value="">Select a user...</option>
												{inviteCandidates
													.filter(u => (u.full_name || "").toLowerCase().includes(inviteSearch.toLowerCase()) || (u.email || "").toLowerCase().includes(inviteSearch.toLowerCase()))
													.map(u => (
														<option key={u.id} value={u.id}>
															{u.full_name || u.email}{u.full_name && u.email ? ` — ${u.email}` : ""}
														</option>
													))}
											</select>
										</div>
										<DialogFooter>
											<Button type="button" variant="secondary" onClick={inviteMember} disabled={loading || !inviteEmail.trim()}>
												Invite by Email
											</Button>
											<Button type="button" onClick={inviteExistingUser} disabled={loading || !selectedInviteUserId}>
												Add Selected
											</Button>
										</DialogFooter>
									</div>
								</DialogContent>
							</Dialog>
						</div>
					</CardHeader>
					<CardContent>
						<div className="space-y-3">
							{members.length === 0 ? (
								<p className="text-sm text-muted-foreground">No members yet.</p>
							) : (
								members.map((m) => (
									<div key={m.id} className="flex items-center justify-between rounded-md border p-3">
										<div className="flex items-center gap-3">
											<div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm">
												{m.user.full_name?.[0]?.toUpperCase() || "?"}
											</div>
											<div>
												<div className="flex items-center gap-2">
													<span className="font-medium">{m.user.full_name || m.user.email}</span>
													<span className="text-xs text-muted-foreground border rounded px-1">{m.role}</span>
												</div>
												<p className="text-xs text-muted-foreground">Joined {new Date(m.joined_at).toLocaleDateString()}</p>
											</div>
										</div>
										<Button
											variant="outline"
											size="sm"
											onClick={() => removeMember(m.id, m.user_id)}
											disabled={loading || m.role === 'owner'}
										>
											<Trash2 className="h-4 w-4" />
										</Button>
									</div>
								))
							)}
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Danger Zone */}
			<Card className="mt-6 border-destructive/50">
				<CardHeader>
					<CardTitle className="text-destructive">Danger Zone</CardTitle>
				</CardHeader>
				<CardContent>
					<p className="text-sm text-muted-foreground mb-4">
						Deleting a project is permanent and cannot be undone.
					</p>
					<Button variant="destructive" onClick={deleteProject} disabled={loading}>
						<Trash2 className="h-4 w-4 mr-2" />
						Delete Project
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
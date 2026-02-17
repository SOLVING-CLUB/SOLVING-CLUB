import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { getSupabaseClient } from "@/lib/supabase";
import {
	LayoutDashboard,
	CheckSquare,
	Users,
	FolderOpen,
	DollarSign,
	Calendar,
	MessageSquare,
	Settings,
	ArrowLeft,
} from "lucide-react";

const projectNavItems = [
	{ value: "overview", label: "Overview", icon: LayoutDashboard },
	{ value: "tasks", label: "Tasks", icon: CheckSquare },
	{ value: "members", label: "Members", icon: Users },
	{ value: "files", label: "Files", icon: FolderOpen },
	{ value: "finance", label: "Finance", icon: DollarSign },
	{ value: "meetings", label: "Meetings", icon: Calendar },
	{ value: "chat", label: "Chat", icon: MessageSquare },
] as const;

interface ProjectSidebarProps {
	projectId: string;
	projectName?: string;
}

export default function ProjectSidebar({ projectId, projectName: projectNameProp }: ProjectSidebarProps) {
	const [pathname] = useLocation();
	const [projectNameState, setProjectNameState] = useState<string | null>(null);
	const [hash, setHash] = useState(() =>
		typeof window !== "undefined" ? window.location.hash.slice(1) : ""
	);
	const projectName = projectNameProp ?? projectNameState;

	useEffect(() => {
		if (projectNameProp || !projectId) return;
		const supabase = getSupabaseClient();
		supabase
			.from("projects")
			.select("name")
			.eq("id", projectId)
			.single()
			.then(({ data }) => data?.name && setProjectNameState(data.name));
	}, [projectId, projectNameProp]);

	useEffect(() => {
		const onHashChange = () => setHash(window.location.hash.slice(1));
		window.addEventListener("hashchange", onHashChange);
		return () => window.removeEventListener("hashchange", onHashChange);
	}, []);

	const basePath = `/dashboard/projects/${projectId}`;
	const isSettings = pathname === `${basePath}/settings`;
	const activeTab = hash || "overview";

	return (
		<aside className="sidebar-scroll relative z-50 group h-full w-[64px] hover:w-[240px] p-4 flex flex-col bg-background overflow-y-auto border-r transition-[width] duration-200 ease-in-out">
			{/* Back to Projects */}
			<div className="border-b pb-3 mb-2">
				<Link href="/dashboard">
					<a
						className={cn(
							"flex items-center rounded-lg py-2.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground text-muted-foreground",
							"justify-center group-hover:justify-start px-0 group-hover:px-3 gap-0 group-hover:gap-3"
						)}
					>
						<ArrowLeft className="h-4 w-4 shrink-0" />
						<span className="hidden group-hover:inline transition-all duration-200 whitespace-nowrap">
							Back to Dashboard
						</span>
					</a>
				</Link>
				{projectName && (
					<p className="hidden group-hover:block mt-1 truncate px-3 text-xs text-muted-foreground" title={projectName}>
						{projectName}
					</p>
				)}
			</div>

			{/* Project navigation */}
			<nav className="flex-1 flex flex-col gap-2">
				{projectNavItems.map((item) => {
					const href = `${basePath}#${item.value}`;
					const isActive = !isSettings && activeTab === item.value;
					return (
						<a
							key={item.value}
							href={href}
							className={cn(
								"flex items-center rounded-lg py-2.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground",
								"justify-center group-hover:justify-start px-0 group-hover:px-3 gap-0 group-hover:gap-3",
								isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
							)}
						>
							<item.icon className="h-4 w-4 shrink-0" />
							<span className="hidden group-hover:inline transition-all duration-200 whitespace-nowrap">
								{item.label}
							</span>
						</a>
					);
				})}
				<div className="my-2 border-t flex-shrink-0" />
				<Link href={`${basePath}/settings`}>
					<a
						className={cn(
							"flex items-center rounded-lg py-2.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground",
							"justify-center group-hover:justify-start px-0 group-hover:px-3 gap-0 group-hover:gap-3",
							isSettings ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
						)}
					>
						<Settings className="h-4 w-4 shrink-0" />
						<span className="hidden group-hover:inline transition-all duration-200 whitespace-nowrap">
							Settings
						</span>
					</a>
				</Link>
			</nav>
		</aside>
	);
}

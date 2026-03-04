import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { NotificationBell } from "@/components/notification-bell";
import ThemeToggle from "@/components/theme-toggle";
import { useLocation } from "wouter";

export function GlobalHeader() {
	const [, setLocation] = useLocation();
	const profile = useQuery(anyApi.profiles.getMyProfile as any) as any;
	const name = profile?.full_name?.trim() || profile?.email || "Profile";
	const initials = name
		.split(" ")
		.filter(Boolean)
		.slice(0, 2)
		.map((word: string) => word[0])
		.join("")
		.toUpperCase();

	return (
		<div className="flex items-center gap-2">
			<NotificationBell />
			<div className="hidden lg:block">
				<ThemeToggle />
			</div>
			<button
				type="button"
				onClick={() => setLocation("/dashboard/profile")}
				className="ml-2 flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium text-foreground/90 transition hover:bg-accent"
			>
				<span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold uppercase text-background">
					{initials || "SC"}
				</span>
				<span className="hidden sm:inline">{name}</span>
			</button>
		</div>
	);
}

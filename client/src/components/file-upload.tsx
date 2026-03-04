
import { Card, CardContent } from "@/components/ui/card";
import { Upload } from "lucide-react";

interface FileUploadProps {
	projectId: string;
	onFileUploaded?: () => void;
}

export default function FileUpload({ projectId: _projectId, onFileUploaded: _onFileUploaded }: FileUploadProps) {
	return (
		<div className="space-y-4">
			<Card className="border-2 border-dashed border-muted-foreground/25">
				<CardContent className="p-8 text-center">
					<Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-40" />
					<h3 className="text-lg font-semibold mb-2">File Uploads</h3>
					<p className="text-muted-foreground text-sm">
						File upload functionality is temporarily unavailable while the backend migration is in progress.
					</p>
				</CardContent>
			</Card>
		</div>
	);
}

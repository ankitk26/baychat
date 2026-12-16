import { TerminalIcon } from "@phosphor-icons/react";
import { Alert, AlertDescription } from "./ui/alert";

type Props = {
	message: string;
};

export default function AiResponseAlert({ message }: Props) {
	return (
		<Alert className="mb-8" variant="destructive">
			<TerminalIcon />
			<AlertDescription>{message}</AlertDescription>
		</Alert>
	);
}

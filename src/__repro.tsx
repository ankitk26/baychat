import type { VariantProps } from "class-variance-authority";
import * as React from "react";
import { Button } from "~/components/ui/button";

type WrapperProps = React.ComponentProps<typeof Button> &
	VariantProps<typeof Button>;

function Repro({ onClick, ...props }: WrapperProps) {
	return <Button onClick={onClick} {...props} />;
}

export default Repro;

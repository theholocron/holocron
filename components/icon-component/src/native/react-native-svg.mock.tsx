import type { ReactNode } from "react";

// A stand-in for `react-native-svg` in the unit tests (the project aliases the package to this file): the real one draws native
// views, which a browser does not have, and imports `react-native`, which is Flow source a bundler cannot parse. Each part
// becomes an element that records its props.
const part = (tag: string) => {
	const Part = ({ children, ...props }: { children?: ReactNode }) => (
		<div data-part={tag} data-props={JSON.stringify(props)}>
			{children}
		</div>
	);

	return Part;
};

export default part("Svg");
export const Path = part("Path");

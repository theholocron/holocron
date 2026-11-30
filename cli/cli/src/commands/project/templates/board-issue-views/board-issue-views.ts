import type { BoardView } from "../../../../plugin/index.js";

/**
 * The issue-list views of `repo.views` (spec `tech-issue-views`, #2743) that mean the same on a board, written in a
 * board's filter syntax. Every qualifier is one GitHub documents for a project view (`is:`, `type:`, `assignee:@me`,
 * `no:<field>`, `field:value`); `no:parent-issue` reads "Parent issue" as a field, which the docs imply but do not
 * list. Left out on purpose: Backlog (a template already has a view of that name), Blocking (a board has no qualifier
 * for it) and anything that needs `linked:pr` (not documented for a board). Blocked, Ready to start and In flight use
 * the status, which is how a board says the same thing. Both built-in templates use the same list, after their own views.
 */
export const BOARD_ISSUE_VIEWS: BoardView[] = [
	{ name: "Blocked", layout: "table", filter: "is:open status:Blocked" },
	{ name: "Epics", layout: "table", filter: "is:open type:Epic" },
	{ name: "No Epic", layout: "table", filter: "is:open is:issue no:parent-issue -type:Epic" },
	{ name: "Ready to start", layout: "table", filter: "is:open status:Todo -type:Epic" },
	{ name: "In flight", layout: "table", filter: 'is:open status:"In Progress"' },
	{ name: "Mine", layout: "table", filter: "is:open assignee:@me" },
	{ name: "Spikes", layout: "table", filter: "is:open type:Spike" },
];

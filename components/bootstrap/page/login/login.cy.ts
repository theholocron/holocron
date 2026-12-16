import { mockTasks } from "../inbox/tasks/task-list.mock";

describe("The Login Page", () => {
	beforeEach(() => {
		// Mock the authentication request
		cy.intercept("POST", "/authenticate", {
			statusCode: 201,
			body: {
				user: {
					name: "Alice Carr",
					token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9", // betterleaks:allow
				},
			},
		});

		// Mock the tasks fetch request
		cy.intercept("GET", "/tasks", {
			statusCode: 201,
			body: { tasks: mockTasks },
		});
	});

	it("user can authenticate using the login form", () => {
		const email: string = "alice.carr@test.com";
		const password: string = "k12h1k0$5;lpa@Afn"; // betterleaks:allow

		// Visit the home page
		cy.visit("http://localhost:3000/");

		// Fill out the form with typed values
		cy.get("input[name=email]").type(email);
		cy.get("input[name=password]").type(password);

		// Click the sign-in button
		cy.get("button[type=submit]").click();

		// Assert the task list is rendered with 6 tasks
		cy.get('[aria-label="tasks"] [role=listitem]').should("have.length", 6);
		cy.get('[aria-label="title-1"]').should("have.value", "Build a date picker");
	});
});

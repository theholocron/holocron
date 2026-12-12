describe("the listing page", () => {
	const PAGE = "http://localhost:5176/";

	beforeEach(() => {
		cy.visit(PAGE);
	});

	it("greets and lists the users", () => {
		cy.contains("Newton").should("be.visible");
		cy.contains("2 randos").should("not.exist");
		cy.contains("Eleanor Sanchez").should("be.visible");
		cy.contains("Baz Quux").should("be.visible");
	});

	it("shows everyone related to a user, and hides them again", () => {
		cy.contains("Diana").should("not.exist");

		cy.contains("button", "and 2 more").click();
		cy.contains("Diana").should("be.visible");

		cy.contains("button", "Show less").click();
		cy.contains("Diana").should("not.exist");
	});

	it("reports success after adding", () => {
		cy.contains("button", "Add a rando").click();

		cy.get('[aria-label="Added"]').should("be.visible");
	});
});

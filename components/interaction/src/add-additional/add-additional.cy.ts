describe("interaction", () => {
	const INTERACTION = "http://localhost:5175/";

	it("adds and removes rows from the keyboard, keeping the others", () => {
		cy.visit(INTERACTION);
		cy.get("[data-testid^=row-]").should("have.length", 1);

		// `cy.press` sends a real key to the focused button.
		cy.contains("button", "Add").focus();
		cy.press(Cypress.Keyboard.Keys.SPACE);
		cy.get("[data-testid^=row-]").should("have.length", 2);
		cy.press(Cypress.Keyboard.Keys.SPACE);
		cy.get("[data-testid^=row-]").should("have.length", 3);

		cy.get('button[aria-label="Remove"]').eq(1).focus();
		cy.press(Cypress.Keyboard.Keys.SPACE);

		cy.get("[data-testid^=row-]").should("have.length", 2);
		cy.get("[data-testid=row-1]").should("not.exist");
		cy.get("[data-testid=row-2]").should("exist");
	});
});

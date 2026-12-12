describe("Relationship", () => {
	const FORMS = "http://localhost:5174/";

	beforeEach(() => {
		cy.visit(FORMS);
	});

	it("reports a relationship picked from the keyboard", () => {
		cy.contains("label", "Relationship").click();
		// The popover is open: type to filter, then pick with the arrow keys and Enter.
		cy.focused().type("sib");
		cy.get("[role=option]").should("be.visible");
		cy.focused().type("{downArrow}{enter}");
		cy.get("[role=listbox]").should("not.exist");

		cy.get("[data-testid=values]").should("contain", "Sibling");
	});

	it("creates a relationship that is not in the list", () => {
		cy.contains("label", "Relationship").click();
		cy.focused().type("Pen pal");
		cy.contains("[role=option]", "+ Create Pen pal").click();

		cy.get("[data-testid=values]").should("contain", "Pen pal");
	});

	it("closes the list on Escape and drops unpicked text when focus leaves", () => {
		cy.contains("label", "Relationship").click();
		cy.focused().type("zz{esc}");
		cy.get("[role=listbox]").should("not.exist");

		cy.contains("label", "First Name").click();
		cy.get("[role=combobox], input[aria-haspopup=listbox]").first().should("have.value", "");
	});
});

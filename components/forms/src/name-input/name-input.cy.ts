describe("NameInput", () => {
	const FORMS = "http://localhost:5174/";

	beforeEach(() => {
		cy.visit(FORMS);
	});

	it("reports what is typed into the name fields", () => {
		cy.contains("label", "First Name").click();
		cy.focused().type("Leia");
		cy.contains("label", "Last Name").click();
		cy.focused().type("Organa");

		cy.get("[data-testid=values]").should("contain", "Leia").and("contain", "Organa");
	});
});

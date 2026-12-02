describe("responsive study experience", () => {
  for (const width of [390, 650, 1440]) {
    it(`keeps the focus toggle compact, accessible and persistent at ${width}px`, () => {
      cy.viewport(width, 900);
      cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
      cy.get(".main-toolbar button[aria-label='Enable Focus mode']")
        .should("be.visible").and("have.attr", "aria-pressed", "false")
        .then(($button) => { expect($button[0].getBoundingClientRect().width).to.be.lessThan(55); });
      cy.get(".main-toolbar button[aria-label='Enable Focus mode']").focus();
      cy.press(Cypress.Keyboard.Keys.SPACE);
      cy.get(".main-toolbar button[aria-label='Disable Focus mode']").should("have.attr", "aria-pressed", "true");
      cy.get(".app-shell").should("have.class", "focus-mode");
      cy.reload();
      cy.get(".main-toolbar button[aria-label='Disable Focus mode']").should("have.attr", "aria-pressed", "true");
      cy.get(".main-toolbar button[aria-label='Disable Focus mode']").click();
      cy.get(".app-shell").should("not.have.class", "focus-mode");
    });
  }
  it("labels the focus toggle in Portuguese and keeps its state", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".language-switch").click();
    cy.get(".main-toolbar button[aria-label='Ativar modo de foco']").should("have.attr", "aria-pressed", "false").click();
    cy.get(".main-toolbar button[aria-label='Desativar modo de foco']").should("have.attr", "aria-pressed", "true");
    cy.reload();
    cy.get(".main-toolbar button[aria-label='Desativar modo de foco']").should("have.attr", "aria-pressed", "true");
  });
  it("switches language using one button and remembers the selection", () => {
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".language-switch").should("have.attr", "data-locale", "en").click();
    cy.get("html").should("have.attr", "lang", "pt-BR");
    cy.get(".language-switch").should("have.attr", "data-locale", "pt-BR");
    cy.reload();
    cy.get("html").should("have.attr", "lang", "pt-BR");
    cy.get(".language-switch").click();
    cy.get("html").should("have.attr", "lang", "en");
  });
  function checkDropdownOptions() {
    cy.get("select option").each(($option) => {
      const style = getComputedStyle($option[0]);
      const channels = (value: string) => value.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
      const foreground = channels(style.color);
      const background = channels(style.backgroundColor);
      expect(background.length, "option background is explicitly opaque").to.be.at.least(3);
      expect(background[3] ?? 1, "option background alpha").to.equal(1);
      const luminance = (rgb: number[]) => rgb.slice(0, 3).map((c) => c / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
      const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
      expect((light + 0.05) / (dark + 0.05), `contrast for ${$option.text()}`).to.be.at.least(4.5);
    });
  }

  for (const atmosphere of ["day", "dusk", "night"]) {
    for (const focus of [false, true]) {
      it(`keeps dropdown options readable in ${atmosphere}${focus ? " focus mode" : ""}`, () => {
        cy.viewport(650, 900);
        cy.visit("/", { onBeforeLoad(window) {
          window.localStorage.setItem("cloud-certification-lab:atmosphere", atmosphere);
          window.localStorage.setItem("cloud-certification-lab:focus-mode", String(focus));
        } });
        cy.get(".certification-card").should("have.length", 3);
        checkDropdownOptions();
        cy.contains("button", "Practice").first().click();
        cy.get(".setup-card select").should("exist");
        cy.contains("label", "Timed practice").find("input").check({ force: true });
        cy.get(".setup-card select").should("have.length", 2);
        checkDropdownOptions();
        cy.contains("button", "Start practice").click();
        cy.get(".question-panel select").should("exist");
        checkDropdownOptions();
      });
    }
  }

  for (const [width, height] of [[390, 844], [650, 900], [1024, 768], [1440, 900]]) {
    it(`keeps navigation, controls and certification choices usable at ${width}px`, () => {
      cy.viewport(width, height);
      cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
      cy.get(".certification-card").should("have.length", 3);
      cy.document().its("documentElement.scrollWidth").should("be.lte", width);
      cy.get(".language-switch").should("be.visible");
      cy.get(".main-toolbar select[aria-label='Certification']").should("be.visible");
      cy.get(".atmosphere-toggle").should("be.visible");
      cy.contains("button.certification-card", "AIB-C01").click();
      cy.get("select[aria-label='Certification']").should("have.value", "aib-c01");
      cy.get(".study-overview-heading").should("contain.text", "AIB-C01");
      cy.get(".primary-nav").contains("button", "Practice").focus();
      if (width > 780) cy.get(".sidebar").should("have.css", "width", "236px");
      cy.get(".primary-nav").contains("button", "Practice").click();
      cy.get(".setup-card").should("be.visible");
      cy.document().its("documentElement.scrollWidth").should("be.lte", width);
    });
  }

  it("uses a compact header and toolbar in split view", () => {
    cy.viewport(650, 900);
    cy.visit("/", { onBeforeLoad(window) { window.localStorage.clear(); } });
    cy.get(".sidebar").then(($sidebar) => expect($sidebar[0].getBoundingClientRect().height).to.be.lessThan(150));
    cy.get(".main-toolbar").should("have.css", "flex-direction", "row");
    cy.get(".certification-grid").should("have.css", "grid-template-columns").then((columns) => {
      expect(columns.split(" ")).to.have.length(2);
    });
    cy.get(".certification-card").first().should("be.visible");
  });
});

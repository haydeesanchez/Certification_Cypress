// cypress/e2e/Test_scenario2.cy.js

describe("Scenario 2", () => {
  const URL = "https://www.testmu.ai/selenium-playground/";

  // =========================
  // Helpers
  // =========================
  const valueFor = ({ type, key }) => {
    if (type === "email" || key.includes("email")) return "haydee.test@test.com";
    if (type === "tel" || key.includes("phone") || key.includes("tel")) return "5512345678";
    if (key.includes("zip") || key.includes("postal")) return "01000";
    if (key.includes("city")) return "Mexico City";
    if (key.includes("state")) return "CDMX";
    if (key.includes("address")) return "Av Reforma 123";
    if (key.includes("first")) return "Haydee";
    if (key.includes("last")) return "Sanchez";
    if (key.includes("name")) return "Haydee Sanchez";
    if (type === "password" || key.includes("pass")) return "Test12345!";
    return "Test";
  };

  // Set value
  const setValueStable = ($el, value) => {
    const el = $el?.[0];
    if (!el) return;

    if (!Cypress.dom.isAttached(el)) return;

    try {
      el.focus?.();
      el.value = "";
      el.value = value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.blur?.();
    } catch (e) {
      
    }
  };

  const closeOverlaysIfAny = () => {
    cy.get("body").then(($body) => {
      const closeTexts = [/accept/i, /aceptar/i, /got it/i, /ok/i, /close/i, /cerrar/i];

      closeTexts.forEach((rx) => {
        const found = $body
          .find("button,a")
          .toArray()
          .find((el) => rx.test((el.innerText || "").trim()));
        if (found) cy.contains("button,a", rx).first().click({ force: true });
      });

      const candidates = [
        'button[aria-label*="close"]',
        'button[title*="close"]',
        ".close",
        ".modal-close",
        ".cookie-close",
        '[data-testid*="close"]',
      ];

      candidates.forEach((sel) => {
        if ($body.find(sel).length) cy.get(sel).first().click({ force: true });
      });
    });
  };

  // Llenado genérico 
  const fillVisibleRequiredFieldsInForm = ($form) => {
    const $f = Cypress.$($form);

    $f.find("input[required]").filter(":visible").each((_, input) => {
      const $input = Cypress.$(input);
      const type = ($input.attr("type") || "text").toLowerCase();
      const name = ($input.attr("name") || "").toLowerCase();
      const id = ($input.attr("id") || "").toLowerCase();
      const ph = ($input.attr("placeholder") || "").toLowerCase();
      const key = `${name} ${id} ${ph}`;
      setValueStable($input, valueFor({ type, key }));
    });

    $f.find("textarea[required]").filter(":visible").each((_, ta) => {
      setValueStable(Cypress.$(ta), "Probando envío desde Cypress + Axe + Lighthouse");
    });

    // selects required 
    $f.find("select[required]").filter(":visible").each((_, sel) => {
      const $sel = Cypress.$(sel);
      const $opts = $sel.find("option");
      if ($opts.length > 1) {
        sel.value = Cypress.$($opts[1]).val();
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        sel.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    // placeholders típicos
    const maybeFill = (selector, value) => {
      const $el = $f.find(selector).filter(":visible");
      if ($el.length) setValueStable($el.first(), value);
    };

    maybeFill('input[placeholder*="John"]', "Haydee");
    maybeFill('input[placeholder*="Doe"]', "Sanchez");
  };

  // Campos(company, website, country, address1, address2)
  const fillMissingFields = ($form) => {
    const $f = Cypress.$($form);

    // Company
    const $company = $f.find("#company");
    if ($company.length) setValueStable($company, "Testmu Automation");

    // Website
    const $website = $f.find("#websitename");
    if ($website.length) setValueStable($website, "https://example.com");

    // Country -> Mexico (MX)
    const $country = $f.find('select[name="country"]');
    if ($country.length) {
      const el = $country[0];
      el.value = "MX";
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }

    // Address 1
    const $address1 = $f.find("#inputAddress1");
    if ($address1.length) setValueStable($address1, "Av Reforma 123");

    // Address 2
    const $address2 = $f.find("#inputAddress2");
    if ($address2.length) setValueStable($address2, "Col Centro");
  };

  // Validar que NO queden required inválidos antes de submit
  const assertNoInvalidFields = ($form) => {
    const $f = Cypress.$($form);
    const $invalid = $f.find("input:invalid, textarea:invalid, select:invalid");

    if ($invalid.length) {
      const names = [...$invalid].map(
        (el) => el.name || el.id || el.placeholder || el.getAttribute("aria-label") || el.tagName
      );
      cy.task("log", `❌ Invalid fields: ${names.join(" | ")}`);
    }

    expect($invalid.length, "No invalid required fields").to.eq(0);
  };

  const submitForm = ($form) => {
    const formEl = $form?.[0];
    if (formEl && typeof formEl.requestSubmit === "function") {
      formEl.requestSubmit();
      return;
    }

    const $btn = Cypress.$($form).find("button[type='submit'], input[type='submit']").filter(":visible").first();
    if ($btn.length) cy.wrap($btn).click({ force: true });
  };

  // Validación de éxito 
  const assertSuccess = () => {
    const successRegex =
      /gracias por contactarnos|nos pondremos en contacto|thanks for contacting us|we will get back to you shortly|success/i;

    // 1) Si aparece el texto en el DOM
    cy.contains(successRegex, { timeout: 20000 }).then(
      () => {
        // encontrado 
        cy.task("log", "✅ Success text found");
      },
      () => {
        // 2) Si no aparece el texto, buscamos indicadores comunes visibles
        cy.get("body").then(($body) => {
          const $success = $body.find("p.success-msg, .success-msg, .alert-success, .toast-success");
          const anyVisible =
            $success.toArray().some((el) => Cypress.$(el).is(":visible")) ||
            $body.find("p.success-msg:not(.hidden), .success-msg:not(.hidden)").filter(":visible").length > 0;

          if (anyVisible) {
            cy.task("log", "✅ Success indicator visible");
            return;
          }

          // 3) Debug
          const htmlSnippet = ($body.find("form").first().parent().html() || "").slice(0, 900);
          cy.task("log", "❌ No success message visible. HTML snippet (first 900 chars):");
          cy.task("log", htmlSnippet);

          const invalidCount = $body.find("input:invalid, textarea:invalid, select:invalid").length;
          cy.task("log", `Invalid required fields count (page-wide): ${invalidCount}`);

          expect(anyVisible, "Expected a visible success indicator").to.eq(true);
        });
      }
    );
  };

  // =========================
  // Test
  // =========================
  it("Completa y envía el input form, valida a11y y performance, y verifica mensaje final", () => {
    cy.viewport("samsung-note9");
    cy.visit(URL, { failOnStatusCode: false });

    // 'complete' 
    cy.document({ timeout: 20000 }).its("readyState").should("not.eq", "loading");
    cy.get("body", { timeout: 20000 }).should("exist");

    closeOverlaysIfAny();

    // Ir a "Submit input form"
    cy.contains("a,button", /submit\s*input\s*form|input\s*form/i, { timeout: 20000 })
      .should("be.visible")
      .click({ force: true });

    // Tomar el form visible 
    cy.get("form", { timeout: 20000 })
      .then(($forms) => {
        const $form = Cypress.$($forms).filter(":visible").first();
        expect($form.length, "visible form exists").to.be.greaterThan(0);
        return $form;
      })
      .then(($form) => {

        // A11y (skipFailures = true)
        cy.injectAxe();
        cy.checkA11y(
          $form[0],
          { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } },
          (violations) => {
            cy.task("log", `A11Y violations found: ${violations.length}`);
            if (violations.length) {
              const report = violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                description: v.description,
                help: v.help,
                nodes: v.nodes.length,
              }));
              cy.task("log", JSON.stringify(report, null, 2));
            }
          },
          true
        );

        // llenar TODO
        fillVisibleRequiredFieldsInForm($form);
        fillMissingFields($form);

        // pausa 
        cy.wait(1200);

        // validar required antes de submit
        assertNoInvalidFields($form);

        // submit
        submitForm($form);
      });

    // éxito
    assertSuccess();

    // Lighthouse (si task existe)
    const thresholds = { performance: 50, accessibility: 50, "best-practices": 50, seo: 50 };
    const lighthouseOptions = {
      formFactor: "mobile",
      screenEmulation: { mobile: true, disable: false, width: 360, height: 740, deviceScaleRatio: 3 },
    };

    cy.url().then((url) => {
      cy.task("lighthouse", { url, thresholds, lighthouseOptions });
    });

    cy.clearCookies();
    cy.clearLocalStorage();
  });
});

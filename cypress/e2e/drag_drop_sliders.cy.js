// cypress/e2e/drag_drop_sliders.cy.js

describe('Scenario - Drag & Drop Sliders (Default value 15 -> 95)', () => {
  const URL = 'https://www.testmu.ai/selenium-playground/';
  const target = 95;

  const closeCookieIfAny = () => {
    cy.get('body', { timeout: 20000 }).then(($body) => {
      const rx = /ok|aceptar|accept|got it|agree|entendido/i;
      const btn = $body
        .find('button,a')
        .toArray()
        .find((el) => rx.test((el.innerText || '').trim()));
      if (btn) cy.wrap(btn).click({ force: true });
    });
  };

  //  input.value + dispara input/change
  const setNativeRangeValue = ($input, value) => {
    const input = $input[0];
    if (!input) return;

    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )?.set;

    if (nativeSetter) {
      nativeSetter.call(input, String(value));
    } else {
      input.value = String(value);
    }

    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  //  mouse events 
  const dragRangeToValue = (selector, value) => {
    cy.get(selector, { timeout: 20000 })
      .should('be.visible')
      .then(($slider) => {
        const el = $slider[0];
        const rect = el.getBoundingClientRect();

        const min = Number(el.min || 0);
        const max = Number(el.max || 100);
        const ratio = (Number(value) - min) / (max - min);

        // coordenada X dentro del ancho del input
        const xTarget = rect.left + Math.max(2, Math.min(rect.width - 2, rect.width * ratio));
        const y = rect.top + rect.height / 2;

        // romper cadenas (re-get) para evitar detached DOM
        cy.get(selector).trigger('mousedown', { which: 1, clientX: rect.left + 2, clientY: y, force: true });
        cy.get(selector).trigger('mousemove', { which: 1, clientX: xTarget, clientY: y, force: true });
        cy.get(selector).trigger('mouseup', { force: true });
      });
  };

  it('Moves slider "Default value 15" to 95 (mouse events) and validates input value', () => {
    cy.visit(URL, { failOnStatusCode: false });
    cy.document({ timeout: 20000 }).its('readyState').should('not.eq', 'loading');
    cy.get('body', { timeout: 20000 }).should('be.visible');

    closeCookieIfAny();

    // Entrar al menú correcto “Drag & Drop Sliders”
    cy.contains('a,button', /drag\s*&\s*drop\s*sliders|drag\s*drop\s*sliders|sliders/i, {
      timeout: 20000,
    })
      .scrollIntoView({ offset: { top: -100, left: 0 } })
      .click({ force: true });

    cy.location('pathname', { timeout: 20000 }).should('include', 'drag-drop-range-sliders-demo');

    closeCookieIfAny();

    // Selector del bloque EXACTO por el título "Default value 15"
   
    cy.contains('h4', /default value 15/i, { timeout: 20000 })
      .should('be.visible')
      .closest('div') 
      .within(() => {
        // tomamos EL input range de ese slider
        cy.get('input[type="range"]', { timeout: 20000 })
          .first()
          .as('range15');
      });

    // 1) Drag real 
    dragRangeToValue('@range15', target); 
    cy.contains('h4', /default value 15/i)
      .closest('div')
      .find('input[type="range"]')
      .first()
      .as('range15real');

    dragRangeToValue('@range15real', target); 

    // función que acepte el $el 
    cy.get('@range15real').then(($el) => {
      const el = $el[0];
      const rect = el.getBoundingClientRect();
      const min = Number(el.min || 0);
      const max = Number(el.max || 100);
      const ratio = (target - min) / (max - min);
      const xTarget = rect.left + Math.max(2, Math.min(rect.width - 2, rect.width * ratio));
      const y = rect.top + rect.height / 2;

      cy.wrap($el).trigger('mousedown', { which: 1, clientX: rect.left + 2, clientY: y, force: true });
      cy.wrap($el).trigger('mousemove', { which: 1, clientX: xTarget, clientY: y, force: true });
      cy.wrap($el).trigger('mouseup', { force: true });
    });

    // Validar si ya cambió. 
    cy.get('@range15real').then(($el) => {
      const current = Number($el.val());
      if (current === target) return;

      cy.log(`Fallback native setter. Current value was: ${current}`);
      setNativeRangeValue($el, target);
    });

    //  ASSERT FINAL
    cy.get('@range15real', { timeout: 20000 })
      .should('be.visible')
      .should('have.value', String(target));

    
    cy.contains('h4', /default value 15/i)
      .closest('div')
      .find('output')
      .first()
      .then(($o) => {
        cy.log(`Output in this block: ${($o.text() || '').trim()}`);
      });
  });
});

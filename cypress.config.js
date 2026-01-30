// cypress.config.js
const { defineConfig } = require("cypress");
const { lighthouse, prepareAudit } = require("@cypress-audit/lighthouse");

module.exports = defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      // Necesario para que Lighthouse use el mismo Chrome de Cypress
      on("before:browser:launch", (browser = {}, launchOptions) => {
        prepareAudit(launchOptions);
        return launchOptions;
      });

      on("task", {
        lighthouse: lighthouse(), // ✅ este task corre en Node

        // ✅ opcional: si quieres seguir usando cy.task('log', 'mensaje')
        log(message) {
          // imprime en consola de Node
          console.log(message);
          return null;
        },
      });

      return config;
    },
  },
});

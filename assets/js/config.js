/* ============================================================
   Fuji Axis — site configuration
   ------------------------------------------------------------
   Edit this single file to connect the contact form and set
   contact details. No build step required.

   Contact form options (pick ONE):

   1) Web3Forms (free, recommended — no backend needed)
      - Create an access key at https://web3forms.com
      - Set FORM_PROVIDER = "web3forms"
      - Paste the key into WEB3FORMS_ACCESS_KEY
      (FORM_ENDPOINT can stay as the default below.)

   2) Formspree
      - Create a form at https://formspree.io and copy its endpoint
      - Set FORM_PROVIDER = "formspree"
      - Set FORM_ENDPOINT = "https://formspree.io/f/xxxxxxx"

   3) Any custom endpoint that accepts a JSON POST
      - Set FORM_PROVIDER = "generic"
      - Set FORM_ENDPOINT = "https://your-endpoint.example/submit"

   If nothing is configured, the form falls back to opening the
   visitor's email client (uses CONTACT_EMAIL).
   ============================================================ */
window.FA_CONFIG = {
  /* "web3forms" | "formspree" | "generic" */
  FORM_PROVIDER: "web3forms",

  /* Web3Forms access key (only used when FORM_PROVIDER === "web3forms") */
  WEB3FORMS_ACCESS_KEY: "",

  /* Endpoint URL (Web3Forms default shown; override for Formspree/custom) */
  FORM_ENDPOINT: "https://api.web3forms.com/submit",

  /* Fallback email used if the form is not yet connected */
  CONTACT_EMAIL: "horikoshiseita@gmail.com",

  /* Subject line prefix for submitted inquiries */
  SUBJECT_PREFIX: "[富士アクシス] お問い合わせ",
};

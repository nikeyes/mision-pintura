/** A round medal of steel with two wings and a golden sight. Every one needs its own `id`, because hidden ones do not share their colours. */
export const medal = (id) => `<svg viewBox="0 0 120 80" aria-hidden="true">
  <defs>
    <linearGradient id="steel-${id}" x2="0" y2="1"><stop stop-color="#f4fbff"/><stop offset=".5" stop-color="#7f9db5"/><stop offset="1" stop-color="#33506a"/></linearGradient>
    <radialGradient id="deep-${id}"><stop stop-color="#2f8fd6"/><stop offset="1" stop-color="#0a2340"/></radialGradient>
    <linearGradient id="gold-${id}" x2="0" y2="1"><stop stop-color="#ffe9a8"/><stop offset="1" stop-color="#e08a1c"/></linearGradient>
  </defs>
  <path fill="url(#steel-${id})" d="M34 30L2 18l10 16-6 1 12 12-5 2 26 13zM86 30l32-12-10 16 6 1-12 12 5 2-26 13z"/>
  <circle cx="60" cy="40" r="34" fill="url(#steel-${id})"/><circle cx="60" cy="40" r="27" fill="url(#deep-${id})"/>
  <g fill="none" stroke="url(#gold-${id})" stroke-width="4.5"><circle cx="60" cy="40" r="13"/><path d="M60 18v13M60.100 49v13M38 40h13M69 40.100h13"/></g><circle cx="60" cy="40" r="3.5" fill="#ffe9a8"/>
</svg>`;

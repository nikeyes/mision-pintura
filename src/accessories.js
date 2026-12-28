const NIGHT = '#0a0620';

/** What a pet can wear, one in each `place`. The drawings fit over the face of any monster (`monsterDrawing.js`). */
export const ACCESSORIES = {
  bow: { name: 'Lazo', place: 'head', price: 15, drawing: '<path d="M.55-.95L.05-1.3V-.6ZM.55-.95L1.05-1.3V-.6Z" fill="#ff5fa8" stroke="#ff5fa8" stroke-width=".1" stroke-linejoin="round"/><circle cx=".55" cy="-.95" r=".16" fill="#ffd84a"/>' },
  partyHat: { name: 'Gorro de fiesta', place: 'head', price: 20, drawing: '<path d="M-.5-.8L0-1.95L.5-.8Q0-.62-.5-.8Z" fill="#2fe0c0"/><path d="M-.36-1.12L.42-.98M-.2-1.5L.24-1.4" stroke="#ff2bd6" stroke-width=".13"/><circle cy="-1.95" r=".18" fill="#ffd84a"/>' },
  woolHat: { name: 'Gorro de lana', place: 'head', price: 30, drawing: '<path d="M-.85-.7Q-.85-1.6 0-1.6Q.85-1.6 .85-.7Z" fill="#ff3355"/><path d="M-.92-.68Q0-.98 .92-.68" stroke="#fff" stroke-width=".28" stroke-linecap="round" fill="none"/><circle cy="-1.68" r=".22" fill="#fff"/>' },
  glasses: { name: 'Gafas de estrella', place: 'eyes', price: 25, drawing: [-0.4, 0.4].map((x) => `<path transform="translate(${x} -.25)" d="M0-.5L.14-.18L.48-.15L.22 .08L.3 .42L0 .23L-.3 .42L-.22 .08L-.48-.15L-.14-.18Z" fill="#ffe14a55" stroke="#ff2bd6" stroke-width=".1" stroke-linejoin="round"/>`).join('') },
  sunglasses: { name: 'Gafas de sol', place: 'eyes', price: 40, drawing: `<path d="M-.85-.5H.85L.78-.12Q.7 .1 .4 .1Q.12 .1 .06-.2H-.06Q-.12 .1-.4 .1Q-.7 .1-.78-.12Z" fill="${NIGHT}" stroke="#5ffbff" stroke-width=".05"/><path d="M-.65-.35L-.45-.05M.2-.35L.4-.05" stroke="#fff8" stroke-width=".07"/>` },
  scarf: { name: 'Bufanda', place: 'neck', price: 30, drawing: '<path d="M-.9 .72Q0 1.2 .9 .72" stroke="#5ffbff" stroke-width=".3" stroke-linecap="round" fill="none"/><path d="M.4 .95L.55 1.45" stroke="#5ffbff" stroke-width=".3"/><path d="M-.45 .85L-.4 1.12M.02 .92V1.2M.4 1.2L.62 1.15" stroke="#4a35c8" stroke-width=".1"/>' },
  bowTie: { name: 'Pajarita', place: 'neck', price: 20, drawing: '<path d="M0 .95L-.5 .68V1.22ZM0 .95L.5 .68V1.22Z" fill="#ffd84a" stroke="#ffd84a" stroke-width=".08" stroke-linejoin="round"/><circle cy=".95" r=".14" fill="#ff3355"/>' },
};

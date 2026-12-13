// Closes the dialog when navigating (client-side) to /categories while it's open: a slot keeps showing
// its last page during soft navigation unless the new URL matches something in the slot.
// (Explicit per-route files instead of a [...catchAll]: route groups add no URL segment, so a
// catch-all here would also claim /login and /signup from the (auth) group and 404 them.)
export default function ModalClosed() {
  return null;
}

// The @modal slot shows nothing unless an intercepted route matches (a dialog is open).
// Used on a hard load (refresh, direct link), when Next.js can't know the slot's state.
export default function ModalDefault() {
  return null;
}

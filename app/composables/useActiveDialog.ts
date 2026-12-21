// Native dialogs close through Escape as well as explicit buttons.
export function useActiveDialog() {
  return useState<string | null>("active-dialog", () => null);
}

/** Opt-in: show long Vite/env auth and proxy copy on the dashboard. Default off for operator UI. */
export function showArmsDevAuthNotes(): boolean {
  return import.meta.env.VITE_SHOW_ARMS_DEV_AUTH_NOTES === 'true'
}

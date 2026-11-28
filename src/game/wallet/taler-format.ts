const amount = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })

/** Format a balance with German digit grouping, e.g. `1.234`. */
export const formatTaler = (taler: number) => amount.format(taler)

/** Format a balance change for a floating notice, e.g. `+35 Taler` or `−20 Taler` with a true minus sign. */
export const formatTalerChange = (change: number) => `${change < 0 ? '−' : '+'}${formatTaler(Math.abs(change))} Taler`

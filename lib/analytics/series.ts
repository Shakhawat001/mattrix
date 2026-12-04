import type { AppInfo } from "./queries"

// Every chart color has one job, the same on every page (see the comment in app/globals.css):
//
//   - An app hue (--series-1 to --series-4) says which app. It is used for nothing else, so
//     on an app's own pages its single-measure charts wear its hue too.
//   - Green is a gain and red is a loss (FLOW.gain, FLOW.loss), each with a softer step for
//     the lesser of two gains or losses.
//   - Gray (FLOW.neutral) is neither: still open, a fee, or the apps folded into "Other".
//
// Two rules from the dataviz guidance hold for the app hues:
//
//   1. Color follows the entity, never its rank. Filtering apps in or out must not repaint
//      the ones that stay, so a slot is handed out by when an app was created, counting
//      every app (hidden ones too), not by its place in the list on screen.
//   2. There are four hues and they are never cycled or generated. Green and red are kept
//      for gains and losses, so only four hues stay clear of them and of each other. An app
//      past the fourth folds into one gray "Other" series in the charts, unless you chose it
//      a color in Settings. It still has its own row in every table.

export const SLOT_COUNT = 4
export const OTHER_KEY = "other"
export const OTHER_COLOR = "var(--series-other)"

/** The colors that mean the same thing in every chart, whichever app it shows. */
export const FLOW = {
  gain: "var(--flow-gain)",
  gainSoft: "var(--flow-gain-soft)",
  loss: "var(--flow-loss)",
  lossSoft: "var(--flow-loss-soft)",
  neutral: "var(--flow-neutral)",
} as const

/** What a page's own single-measure charts and sparklines wear: the app's hue on its pages, ink on the all-apps page. */
export const TOTAL_COLOR = "var(--foreground)"
const HEX = /^#[0-9a-fA-F]{6}$/

export type SeriesDef = {
  key: string
  label: string
  color: string
  /** The color of a value below zero, when the sign is the point (net installs). */
  negativeColor?: string
}

export const slotColor = (slot: number): string => `var(--series-${slot + 1})`

type ColorInput = Pick<AppInfo, "id" | "color" | "createdAt">

/** App id to color. Null means the app has no color of its own and folds into "Other". */
export function appColors(all: ColorInput[]): Map<string, string | null> {
  const ordered = [...all].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1))
  return new Map(ordered.map((app, slot) => [app.id, app.color && HEX.test(app.color) ? app.color : slot < SLOT_COUNT ? slotColor(slot) : null]))
}

/** The color to paint a swatch for an app: its own, or the gray "Other". */
export const swatchColor = (colors: Map<string, string | null>, appId: string): string => colors.get(appId) ?? OTHER_COLOR

export type AppSeries = {
  /** One series per app that has a color, then one "Other" if any app has none. */
  series: SeriesDef[]
  /** Which series an app's numbers belong to. */
  keyOf: (appId: string) => string
}

export function appSeries(apps: Pick<AppInfo, "id" | "label">[], colors: Map<string, string | null>): AppSeries {
  const series: SeriesDef[] = []
  let hasOther = false
  for (const app of apps) {
    const color = colors.get(app.id)
    if (color) series.push({ key: app.id, label: app.label, color })
    else hasOther = true
  }
  if (hasOther) series.push({ key: OTHER_KEY, label: "Other apps", color: OTHER_COLOR })
  return { series, keyOf: (appId) => (colors.get(appId) ? appId : OTHER_KEY) }
}

/**
 * MRR movement, in the order the columns stack: New sits on the zero line above, Contraction
 * on it below, so the strong gain and the soft loss touch, and the two softer steps sit outermost.
 */
export const MOVEMENT_SERIES: (SeriesDef & { metric: "newMrrCents" | "expansionMrrCents" | "contractionMrrCents" | "churnedMrrCents"; sign: 1 | -1 })[] = [
  { key: "new", label: "New", metric: "newMrrCents", sign: 1, color: FLOW.gain },
  { key: "expansion", label: "Expansion", metric: "expansionMrrCents", sign: 1, color: FLOW.gainSoft },
  { key: "contraction", label: "Contraction", metric: "contractionMrrCents", sign: -1, color: FLOW.lossSoft },
  { key: "churn", label: "Churn", metric: "churnedMrrCents", sign: -1, color: FLOW.loss },
]

/** The two causes of a loss. Both are losses, so both are red: the full red is the one you can act on. */
export const CAUSE_SERIES = {
  storeInactive: { key: "storeInactive", label: "Store inactive", color: FLOW.lossSoft },
  merchantLeft: { key: "merchantLeft", label: "Merchant left", color: FLOW.loss },
} satisfies Record<string, SeriesDef>

/** What a finished task did to the diagram, e.g. "New: Email queue. Changed: Orders API." */
export type News = { line: string; url: string }

declare module 'claude-code' {
  interface PluginState {
    composer: { news: Shaped<News | null> }
  }
}

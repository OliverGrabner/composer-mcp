import { describe, expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

const URL = 'https://usecomposer.com/diagram/3a5143ce-215f-486e-8fb3-98fbd80620d5'
const LINE = 'New: Email queue. Changed: Orders API.'
/** As Composer's server answers */
const ANSWERS: Record<string, string> = {
  update_diagram: `What is new on the diagram. Unless the user has it open, they only learn of it from you:\n${LINE} ${URL}\n\nStill missing on the diagram, add what you know:\n- queue: no path to its code`,
  create_diagram: `'Flower shop' is ready to be drawn.\n\nThe user can watch it being drawn at ${URL}, from the first call of update_diagram on.\n\nTo draw a system from its code, look for:`,
  get_diagram: `Flower shop\n${URL}\nflower/shop\n\nComponents\n- api (backend) "Orders API"`,
}

const BAND = { plugin: 'composer', component: 'AbovePrompt', requestId: 'above-prompt', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {} } } as const

type Engine = Parameters<TestBody>[0]
/** Claude uses a tool of Composer, or works on the code. The other fields of these events don't matter here. */
const use = ($: Engine, tool: string) => $.tool.call({ tool: `mcp__composer-local__${tool}` } as never)
const work = async ($: Engine, tool: 'Write' | 'Bash', agentId?: string) => (await $.tool.call({ tool, agentId } as never)).context?.join() ?? ''
const say = ($: Engine) => $.prompt.submit({ text: 'Next' } as never)
const composer = async ($: Engine) => (await $.command.run({ command: 'composer', args: '' } as never)).text

/** Claude Code beneath the plugin: a server that answers, a store and a screen */
function engine(on: Parameters<TestBody>[1], { surfaces = ['vscode'], isDown = false, answers = ANSWERS } = {}) {
  const stored = new Map<string, unknown>()
  on('tool.call', (_, e) => isDown ? { result: {}, isError: true, text: `Not possible at ${URL}` } : { result: {}, text: answers[String(e.tool).split('__')[2] ?? ''] ?? 'Done' })
  on('session.root', () => ({ value: '/shop' }))
  on('session.surfaces', () => ({ value: surfaces as ['vscode'] }))
  on('store.set', (_, e) => { stored.set(e.key, e.value); return { value: undefined } })
  on('store.get', (_, e) => ({ value: stored.get(e.key) }))
  on('command.register', () => ({ value: { command: 'composer' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('prompt.submit', (_, e) => ({ text: e.text }))
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
}

/** What stands above the prompt */
async function band($: Engine, surface: 'vscode' | 'desktop' | 'terminal' = 'vscode') {
  const ui = await $.ui.mount({ ...BAND, surface })
  const link = await ui.find({ type: 'Link' })
  const shown = link && { line: (await ui.find({ type: 'Text' }))?.text, url: (link.props as { href: string }).href }
  return { ui, shown }
}

describe('after a task', () => {
  test('one line says what is new, with the link to the diagram', async ($, on) => {
    engine(on)
    expect((await use($, 'update_diagram')).context?.length).toBe(1)
    for (const surface of ['vscode', 'desktop', 'terminal'] as const) {
      const { ui, shown } = await band($, surface)
      expect(shown).toEqual({ line: LINE, url: URL })
      await ui.unmount()
    }
  })

  test('it goes away with the next message, or when you hide it', async ($, on) => {
    engine(on)
    await use($, 'update_diagram')
    await say($)
    const next = await band($)
    expect(next.shown).toBe(undefined)
    await next.ui.unmount()

    await use($, 'update_diagram')
    const { ui } = await band($)
    await ui.press({ key: 'hide' })
    expect(await ui.find({ type: 'Link' })).toBe(undefined)
    await ui.unmount()
  })

  test('Claude says it where there is no screen', async ($, on) => {
    engine(on, { surfaces: [] })
    expect((await use($, 'update_diagram')).context).toBe(undefined)
  })

  test('there is none for a tool that only reads, or that failed', async ($, on) => {
    engine(on)
    await use($, 'get_diagram')
    await use($, 'create_diagram')
    const { ui, shown } = await band($)
    expect(shown).toBe(undefined)
    await ui.unmount()
  })
})

describe('while Claude writes code', () => {
  test('every result reminds it of the diagram, from the first edit until it is up to date', async ($, on) => {
    engine(on)
    expect(await work($, 'Write')).toBe('')  // Nobody has drawn this project
    await say($)
    await use($, 'get_diagram')
    expect(await work($, 'Bash')).toBe('')
    for (const tool of ['Write', 'Bash'] as const) expect(await work($, tool)).toContain(URL)
    await use($, 'update_diagram')
    expect(await work($, 'Bash')).toBe('')
  })

  test('the answer of an older server counts too', async ($, on) => {
    engine(on, { answers: { ...ANSWERS, update_diagram: `End your answer with this line:\n${LINE} ${URL}` } })
    await use($, 'get_diagram')
    expect(await work($, 'Write')).toContain(URL)
    await use($, 'update_diagram')
    expect(await work($, 'Bash')).toBe('')
    const { ui, shown } = await band($)
    expect(shown).toEqual({ line: LINE, url: URL })
    await ui.unmount()
  })

  test('what a subagent writes counts, but only Claude itself is reminded', async ($, on) => {
    engine(on)
    await use($, 'get_diagram')
    expect(await work($, 'Write', 'helper')).toBe('')
    expect(await work($, 'Bash')).toContain(URL)
    await say($)
    expect(await work($, 'Bash')).toBe('')
  })
})

describe('/composer', () => {
  test('gives the link once Claude has used the diagram', async ($, on) => {
    engine(on)
    await $.session.start({ cwd: '/shop', surface: 'terminal', isInteractive: true })
    expect(await composer($)).toBe('Ask Claude to draw this repo in Composer. Then you get the link here.')
    await use($, 'get_diagram')
    expect(await composer($)).toBe(URL)
  })

  test('learns nothing from an error', async ($, on) => {
    engine(on, { isDown: true })
    expect((await use($, 'update_diagram')).context).toBe(undefined)
    expect(await composer($)).toBe('Ask Claude to draw this repo in Composer. Then you get the link here.')
  })
})

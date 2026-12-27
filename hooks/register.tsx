import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ToolCallResult } from 'claude-code'

const COMPOSER_TOOL = /^mcp__.+__(get|create|update|show)_diagram$/
const EDIT_TOOL = /^(Edit|MultiEdit|Write|NotebookEdit)$/
const DIAGRAM = /https?:\/\/\S+\/diagram\/[0-9a-f-]{36}/
/** How `update_diagram` begins its answer: "New: Email queue. Changed: Orders API.", and the link. Older servers say "End your answer" */
const WHAT_IS_NEW = /^(?:What is new on the diagram|End your answer).*:\n(.+) https?:/

const news = atom({ plugin: 'composer', key: 'news' } as const, null, { shape: 'news-2' })

/** The link to the diagram of this project, once Claude has used it on this computer */
const linkOf = async ($: EngineInterface) => await $.store.get(await $.session.root()) as string | undefined
const isDone = (ran: ToolCallResult) => ran.deny === undefined && !ran.isError
/** What only Claude reads, right after the answer of a tool */
const withNote = (ran: ToolCallResult, note: string) => ({ ...ran, context: [...(ran.context ?? []), note] }) as ToolCallResult

export const register: Register = on => {
  /** Code was written for this message, and the diagram doesn't have it yet */
  let isBehind = false

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'composer', description: 'The link to the diagram of this project' })
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    isBehind = false
    await update($, news, () => null)
    return next(e)
  }).catch(($, e, next) => next(e))

  // Deep in the code the diagram is easy to forget. Only what Claude reads right before its answer helps, and nobody knows
  // which result that is. So from the first edit on, all of them say it.
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    if (EDIT_TOOL.test(e.tool) && isDone(ran)) isBehind = true
    const url = isBehind && !e.agentId && await linkOf($)
    return url ? withNote(ran, `The diagram of this repo is ${url}. If your task changes what the system is made of or what a part of it does, call update_diagram before your last answer.`) : ran
  }).catch(($, e, next) => next(e))

  on('tool.call', { tool: COMPOSER_TOOL }, async ($, e, next) => {
    const ran = await next(e)
    const text = ran.text ?? ''
    const url = DIAGRAM.exec(text)?.[0]
    if (!isDone(ran) || !url) return ran
    await $.store.set(await $.session.root(), url)

    const line = WHAT_IS_NEW.exec(text)?.[1]
    if (!line) return ran
    isBehind = false
    // Without a screen (claude -p) Claude says it
    if ((await $.session.surfaces()).length === 0) return ran
    await update($, news, () => ({ line, url }))
    return withNote(ran, 'The user sees this line and its link right below your answer. Leave both out of it.')
    // Whatever goes wrong here, the answer of the tool stands
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const done = await read($, news)
    if (!done || e.props.hasSurvey) return next(e)
    const { Box, Button, Link, Text } = $.ui.resolve(e)
    return (
      <Box gap={1} alignItems="center">
        <Text>{done.line}</Text>
        <Link href={done.url}>See it</Link>
        <Button key="hide" label="Hide" role="dismiss" onPress={() => update($, news, () => null)} />
      </Box>
    )
  })

  on('command.run', { command: 'composer' }, async $ =>
    ({ text: await linkOf($) ?? 'Ask Claude to draw this repo in Composer. Then you get the link here.' }))
}

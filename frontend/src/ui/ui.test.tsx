import { renderToStaticMarkup as render } from 'react-dom/server'
import { expect, it } from 'vitest'
import {
  AgentTile,
  Button,
  ChoiceGroup,
  CodeBox,
  DropZone,
  Field,
  Icon,
  Lockup,
  MonthDots,
  Notice,
  PosterChoice,
  Ramp,
  SourceTabs,
  StepDots,
  TemplateThumb
} from './index'

const noop = () => {}

it('keeps button labels and blocks busy or disabled actions', () => {
  const html = render(
    <Button busy icon="download">
      Download PNG
    </Button>
  )
  expect(html).toContain('<button type="button"')
  expect(html).toContain('aria-busy="true"')
  expect(html).toContain('disabled=""')
  expect(html).toContain('Download PNG')
  expect(html).toContain(render(<Ramp />))
  expect(
    render(
      <Button disabled variant="secondary">
        Save
      </Button>
    )
  ).toContain('disabled=""')
  expect(
    render(
      <Button variant="quiet" icon="download">
        Save
      </Button>
    )
  ).toContain(render(<Icon name="download" />))
})
it('keeps decorative icons and ramps out of names', () => {
  expect(render(<Icon name="copy" />)).toMatch(/<svg .*aria-hidden="true".*viewBox="0 0 24 24"/)
  expect(render(<Ramp />)).toContain('aria-hidden="true"')
})
it('groups sources with one tab stop', () => {
  const html = render(
    <SourceTabs
      options={[
        { id: 'agent', label: 'Ask Agent' },
        { id: 'type', label: 'Type' }
      ]}
      value="agent"
      onChange={noop}
    />
  )
  expect(html).toContain('role="radiogroup"')
  expect(html).toContain('aria-label="Source"')
  expect(html).toMatch(/role="radio" aria-checked="true" tabindex="0"[^>]*>Ask Agent/)
  expect(html).toMatch(/role="radio" aria-checked="false" tabindex="-1"[^>]*>Type/)
})
it('names agent and poster radios', () => {
  const html = render(
    <ChoiceGroup aria-label="Agents">
      <AgentTile selected name="Codex" mark="codex" onSelect={noop} />
    </ChoiceGroup>
  )
  expect(html).toContain('aria-label="Agents" role="radiogroup"')
  expect(html).toContain('role="radio" aria-checked="true"')
  expect(html).toContain('aria-label="Codex"')
  expect(html).toContain('src="/agents/codex.svg"')
  const poster = render(
    <PosterChoice
      poster="one-last-run"
      title="One Last Run"
      note="Your coding agents"
      image="/poster.webp"
      selected={false}
      onSelect={noop}
    />
  )
  expect(poster).toContain('role="radio" aria-checked="false"')
  expect(poster).toContain('One Last Run')
  expect(poster).toContain('Your coding agents')
})
it('explains locked thumbnails', () => {
  const html = render(
    <TemplateThumb name="Pilot Status" shape="portrait" lockedReason="Missing habits" selected={false} onSelect={noop}>
      <svg />
    </TemplateThumb>
  )
  expect(html).toContain('role="radio" aria-checked="false"')
  expect(html).toContain('disabled=""')
  expect(html).toContain('aria-label="Pilot Status"')
  expect(html).toMatch(/aria-describedby="([^"]+)".*id="\1".*>Missing habits</)
})
it('links the field, edited label and error', () => {
  const html = render(
    <Field label="Agent Tokens" value="abc" edited error="Use a number" hint="Tokens" onChange={noop} />
  )
  expect(html).toMatch(/<label for="([^"]+)">Agent Tokens.*edited.*<input id="\1"/)
  expect(html).toContain('aria-invalid="true"')
  expect(html).toMatch(/aria-describedby="([^"]+)".*id="\1".*>Use a number</)
  expect(html).toContain('data-edited="true"')
})
it('marks the current step and disables unavailable steps', () => {
  const html = render(<StepDots step="numbers" enabled={['poster', 'numbers']} onStep={noop} />)
  expect(html).toContain('<nav aria-label="Poster steps"')
  expect(html).toContain('aria-current="step"><span>Numbers')
  expect(html).toContain('disabled=""><span>Template')
})
it.each(['command', 'prompt'] as const)('labels the %s region and copy action', (kind) => {
  const html = render(<CodeBox kind={kind} title="Instructions" text="Read <this>" />)
  expect(html).toMatch(/<section aria-labelledby="([^"]+)".*id="\1".*>Instructions</)
  expect(html).toContain('data-copied="false"')
  expect(html).toContain('<button')
  expect(html).toContain(kind === 'prompt' ? '>Copy Prompt<' : '>Copy<')
  expect(html).toContain('Read &lt;this&gt;')
})
it.each(['idle', 'reading', 'drag', 'error'] as const)('labels a %s file input', (state) => {
  const html = render(<DropZone state={state} onFile={noop} />)
  expect(html).toMatch(/label for="([^"]+)".*input id="\1" type="file"/)
  expect(html).toContain(`data-state="${state}"`)
  expect(html).toContain(`aria-invalid="${state === 'error'}"`)
  expect(html).toContain(`aria-busy="${state === 'reading'}"`)
  expect(html.includes('disabled=""')).toBe(state === 'reading')
})
it('labels all months and missing logs', () => {
  const html = render(<MonthDots missing={[1, 12]} />)
  expect(html).toContain('<ol aria-label="Months Found in Your Logs"')
  expect(html.match(/<li /g)).toHaveLength(12)
  expect(html).toContain('aria-label="January, no logs" data-missing="true"')
  expect(html).toContain('aria-label="February, logs found" data-missing="false"')
  expect(html).toContain('December, no logs')
})
it.each(['info', 'error'] as const)('announces %s notices', (kind) => {
  const html = render(<Notice kind={kind}>Result</Notice>)
  expect(html).toContain(`role="status" data-kind="${kind}"`)
  expect(html).toContain('Result')
})
it('makes the lockup actionable only with a handler', () => {
  expect(render(<Lockup tone="ink" />)).not.toContain('<button')
  expect(render(<Lockup tone="light" onClick={noop} />)).toMatch(/<button type="button".*Re:26.*×.*TolongLabs/)
})

import { openTemplates, type PosterId, type Recap } from '@recap/core'
import { sample } from '@recap/core/sample'

export type Step = 'poster' | 'numbers' | 'template'
export type Source = 'agent' | 'command' | 'type' | 'username'
export type Problem = { where: 'file' | 'username' | 'render'; message: string }

export type State = {
  drawer: 'closed' | 'open'
  step: Step
  poster: PosterId
  source: Source
  recap: Recap
  template: Record<PosterId, string>
  finish: 'idle' | 'rendering' | 'open' | 'closed'
  error: Problem | null
}

export type Action =
  | { type: 'drawer'; to: State['drawer'] }
  | { type: 'step'; to: Step }
  | { type: 'poster'; to: PosterId }
  | { type: 'source'; to: Source }
  | { type: 'recap'; recap: Recap }
  | { type: 'template'; id: string }
  | { type: 'finish'; to: State['finish'] }
  | { type: 'error'; error: Problem | null }

export const initialState: State = {
  drawer: 'closed',
  step: 'poster',
  poster: 'one-last-run',
  source: 'agent',
  recap: sample,
  template: { 'one-last-run': 'token-invaders', 'still-building': 'facts-label' },
  finish: 'idle',
  error: null
}

/** True when the person has given real numbers for this poster. The sample never counts. */
export const hasNumbers = ({ recap, poster }: Pick<State, 'recap' | 'poster'>): boolean =>
  !recap.sample && (poster === 'one-last-run' ? recap.agents !== null : recap.github !== null)

export const canFinish = (state: State): boolean =>
  hasNumbers(state) && openTemplates(state.recap).includes(state.template[state.poster])

export function reduce(state: State, action: Action): State {
  switch (action.type) {
    case 'drawer':
      return { ...state, drawer: action.to }
    case 'step':
      return action.to !== 'poster' && !hasNumbers(state) ? state : { ...state, step: action.to }
    case 'poster':
      return { ...state, poster: action.to, step: 'poster', source: 'agent', finish: 'idle', error: null }
    case 'source':
      return { ...state, source: action.to, error: null }
    case 'recap':
      return { ...state, recap: action.recap, finish: 'idle', error: null }
    case 'template':
      return { ...state, template: { ...state.template, [state.poster]: action.id }, finish: 'idle' }
    case 'finish':
      return action.to !== 'idle' && !canFinish(state) ? state : { ...state, finish: action.to }
    case 'error':
      return { ...state, error: action.error, finish: action.error?.where === 'render' ? 'idle' : state.finish }
  }
}

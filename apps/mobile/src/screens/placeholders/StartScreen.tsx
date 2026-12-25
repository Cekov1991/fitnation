import { useState } from 'react'
import { defaultUnitSystem } from '@fit-nation/shared'
import { SaveStep } from '../../components/start/SaveStep'
import { StartChat } from '../../components/start/StartChat'
import { currentTimezone } from '../../lib/notifications'
import { saveStartAnswers, useStartAnswers } from '../../lib/startAnswersStore'
import type { AuthScreenProps } from '../../navigation/types'

/**
 * The start chat for someone without an account. The answers stay on the phone
 * until there is one; with Google or Apple the app goes on by itself from
 * there (RootNavigator), with an email the form is next.
 */
export function StartScreen({ navigation }: AuthScreenProps<'Start'>) {
  // AuthNavigator has read them by now.
  const answered = useStartAnswers()
  const [initial] = useState(() => answered ?? { unit_system: defaultUnitSystem(currentTimezone()) })
  // Opened by the app itself: they were at the last step when it closed, or signed out to correct their email.
  const [isBack] = useState(() => !!answered && !navigation.canGoBack())

  return (
    <StartChat
      initial={initial}
      opensAt={isBack ? 'save' : undefined}
      asksHeardFrom
      onAnswered={(answers) => void saveStartAnswers(answers)}
      onLeave={() => (navigation.canGoBack() ? navigation.goBack() : navigation.replace('Welcome'))}
      saveStep={(delay) => <SaveStep delay={delay} onEmail={() => navigation.navigate('Register')} />}
    />
  )
}

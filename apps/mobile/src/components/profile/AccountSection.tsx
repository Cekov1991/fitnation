import { View } from 'react-native'
import { Input } from '../ui/Input'
import type { ProfileDraft, SectionErrors } from './profileSections'

interface AccountSectionProps {
  draft: ProfileDraft
  onChange: (patch: ProfileDraft) => void
  errors?: SectionErrors
}

/** "Your account" — name and sign-in email. The question is the page's title. */
export function AccountSection({ draft, onChange, errors = {} }: AccountSectionProps) {
  return (
    <View>
      <Input
        label="Full Name"
        accessibilityLabel="Full Name"
        value={draft.name ?? ''}
        onChangeText={(name) => onChange({ name })}
        placeholder="Your name"
        autoCapitalize="words"
        autoComplete="name"
        error={errors.name}
      />
      <Input
        label="Email Address"
        accessibilityLabel="Email Address"
        value={draft.email ?? ''}
        onChangeText={(email) => onChange({ email: email.trim() })}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={errors.email}
      />
    </View>
  )
}

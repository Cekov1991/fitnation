import { useEffect, useState } from 'react'
import { StyleSheet, Switch } from 'react-native'
import { Megaphone } from 'lucide-react-native'
import { useTheme } from '../../context/ThemeContext'
import { ads, type AdsPerson } from '../../lib/ads'
import { Card } from '../ui/Card'
import { SectionLabel } from '../ui/SectionLabel'
import { ProfileSectionRow } from './ProfileSectionRow'

/**
 * Profile → Account: the way out of telling Meta which ad brought someone here
 * (lib/ads.ts). Only there for the people it is about: adults on a phone in the
 * US. The privacy policy names this place, so change them together.
 */
export function AdMeasurementCard({ id, age }: AdsPerson) {
  const { colors } = useTheme()
  const [on, setOn] = useState<boolean | null>(null)

  useEffect(() => {
    let current = true
    ads.readSwitch({ id, age }).then(
      (value) => { if (current) setOn(value) },
      () => {},
    )
    return () => { current = false }
  }, [id, age])

  if (on === null) return null

  const toggle = (next: boolean) => {
    setOn(next)
    void ads.setSwitch({ id, age }, next)
  }

  return (
    <>
      <SectionLabel style={styles.label}>Privacy</SectionLabel>
      <Card style={styles.card}>
        <ProfileSectionRow
          icon={Megaphone}
          title="Ad measurement"
          summary="Tells Meta that one of its ads brought you here. Never your workouts or food."
          summaryLines={3}
          first
          onPress={() => toggle(!on)}
          right={
            <Switch
              value={on}
              onValueChange={toggle}
              trackColor={{ true: colors.primary, false: colors.segmentTrack }}
              thumbColor={colors.textButton}
            />
          }
        />
      </Card>
    </>
  )
}

const styles = StyleSheet.create({
  label: { marginTop: 8 },
  card: { padding: 0, overflow: 'hidden' },
})

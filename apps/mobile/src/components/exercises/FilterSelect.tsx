import { useState } from 'react'
import { StyleSheet } from 'react-native'
import { ChevronDown } from 'lucide-react-native'
import { OptionSheet } from '../ui/OptionSheet'
import { Pill, usePillContentColor } from '../ui/Pill'

export interface FilterSelectOption {
  value: string
  label: string
}

interface FilterSelectProps {
  /** What it filters: "Muscle", "Equipment". */
  label: string
  options: ReadonlyArray<FilterSelectOption>
  /** The chosen option's value, or null for All. */
  value: string | null
  onChange: (value: string | null) => void
  allLabel?: string
}

/** The OptionSheet needs a real value for "All"; no muscle id or equipment code looks like this. */
const ALL = '__all__'

/**
 * One filter as a pill that opens an OptionSheet with All plus the options.
 * It says what it filters; once something is chosen it says that, and is solid.
 */
export function FilterSelect({ label, options, value, onChange, allLabel = 'All' }: FilterSelectProps) {
  const [open, setOpen] = useState(false)
  const active = value != null
  const contentColor = usePillContentColor(active)
  // A preselected value (swap flow) can arrive before the taxonomy has loaded.
  const chosen = active ? options.find((o) => o.value === value)?.label ?? '…' : allLabel

  return (
    <>
      <Pill
        label={active ? chosen : label}
        spoken={`${label}: ${chosen}`}
        selected={active}
        accessibilityHint="Opens the filter options"
        iconRight={<ChevronDown size={18} color={contentColor} />}
        onPress={() => setOpen(true)}
        style={styles.pill}
      />
      <OptionSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        options={[{ value: ALL, label: allLabel }, ...options]}
        selected={value ?? ALL}
        onSelect={(picked) => onChange(picked === ALL ? null : picked)}
      />
    </>
  )
}

const styles = StyleSheet.create({ pill: { flexShrink: 1 } })

import { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../../context/ThemeContext'
import { MUSCLE_FIELD, MUSCLE_SHAPES, OTHER_MUSCLES, shapeOf, SKIN, type MuscleShape } from './muscleShapes'

interface MuscleMapProps {
  primary: string[]
  secondary: string[]
}

/** Front and back of a body, with the muscles an exercise works lit in the brand's two colors. */
export const MuscleMap = memo(function MuscleMap({ primary, secondary }: MuscleMapProps) {
  const { colors } = useTheme()
  const first = primary.map(shapeOf)
  const second = secondary.map(shapeOf)

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Works ${[...primary, ...secondary].join(', ')}`} style={styles.map}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${MUSCLE_FIELD.width} ${MUSCLE_FIELD.height}`}>
        <Path d={SKIN} fill={colors.bodySkin} />
        <Path d={OTHER_MUSCLES} fill={colors.bodyMuscle} />
        {(Object.keys(MUSCLE_SHAPES) as MuscleShape[]).map((muscle) => (
          <Path
            key={muscle}
            d={MUSCLE_SHAPES[muscle]}
            fill={first.includes(muscle) ? colors.primary : second.includes(muscle) ? colors.done : colors.bodyMuscle}
          />
        ))}
      </Svg>
    </View>
  )
})

const styles = StyleSheet.create({
  map: { width: '100%', maxWidth: 330, aspectRatio: MUSCLE_FIELD.width / MUSCLE_FIELD.height, alignSelf: 'center' },
})

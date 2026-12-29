import { StyleSheet, View } from 'react-native'
import { SCREEN } from '../../constants/layout'
import { useTheme } from '../../context/ThemeContext'
import { SET_BOX } from './SetBox'

/** Where the open set will be, for the moment an exercise's page is still being drawn (PageSlide). */
export function PageOutline() {
  const { colors } = useTheme()
  return (
    <View style={styles.page}>
      <View style={[styles.box, { backgroundColor: colors.bgSurface }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  page: { ...StyleSheet.absoluteFillObject, paddingHorizontal: SCREEN.paddingX, paddingTop: 102 },
  box: { height: 236, borderRadius: SET_BOX.radius },
})

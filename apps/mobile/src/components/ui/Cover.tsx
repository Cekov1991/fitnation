import { StyleSheet } from 'react-native'
import { Image } from 'expo-image'
import { RADIUS } from '../../constants/layout'

/** The picture of a program or a routine, over its name. Without a picture there is no empty frame. */
export function Cover({ uri }: { uri: string | null | undefined }) {
  return uri ? <Image source={{ uri }} style={styles.cover} contentFit="cover" transition={150} /> : null
}

const styles = StyleSheet.create({ cover: { width: '100%', height: 160, borderRadius: RADIUS.row, marginBottom: 14 } })

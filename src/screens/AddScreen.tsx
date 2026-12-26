import Screen, { Placeholder } from '../components/Screen'

export default function AddScreen() {
  return (
    <Screen title="Add a subscription">
      <Placeholder step={4} items={['Popular templates', 'Custom form', 'Paste a bank SMS']} />
    </Screen>
  )
}

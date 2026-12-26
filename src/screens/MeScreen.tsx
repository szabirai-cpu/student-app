import Screen, { Placeholder } from '../components/Screen'

export default function MeScreen() {
  return (
    <Screen title="Me">
      <Placeholder step={4} items={['Currency and allowance', 'Reminders and reminder check', 'App lock, backup and restore']} />
    </Screen>
  )
}

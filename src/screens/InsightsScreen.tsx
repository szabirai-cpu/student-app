import Screen, { Placeholder } from '../components/Screen'

export default function InsightsScreen() {
  return (
    <Screen title="Insights">
      <Placeholder step={4} items={['Next 12 months chart', 'Where it goes', 'Price hikes and savings goal']} />
    </Screen>
  )
}

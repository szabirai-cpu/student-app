import Screen, { Placeholder } from '../components/Screen'

export default function SubsScreen() {
  return (
    <Screen title="Subscriptions">
      <Placeholder step={4} items={['All and Shared lists', 'Totals per month and per year', 'Trials, Student plans and Break planner tiles']} />
    </Screen>
  )
}

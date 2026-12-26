import Screen, { Placeholder } from '../components/Screen'

export default function CalendarScreen() {
  return (
    <Screen title={new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}>
      <Placeholder step={4} items={['Month calendar with charge and trial dots', 'Due this month and left to pay', 'Timeline view']} />
    </Screen>
  )
}

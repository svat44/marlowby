import Journey from './Journey'
import Steps from '../components/Steps'
import Closing from '../components/Closing'

export default function Home() {
  // The 3D journey handles reduced motion itself, by opening straight on the sample boxes.
  return (
    <>
      <Journey />
      <Steps />
      <Closing />
    </>
  )
}

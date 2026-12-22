import OniTAbout from '../OniTAbout/index.jsx'
import OurStory from '../OniTAbout/OurStory.jsx'
import WhyChooseOniT from '../OniTAbout/WhyChooseOniT.jsx'

export default function About() {
  return (
    <div className="about-page-v2">
      {/* 1. What We Do -> 2. Our Story -> 3. Who We Serve */}
      <OniTAbout middleSlot={<OurStory />} />

      {/* 4. Why Choose OniT (above shared Footer) */}
      <WhyChooseOniT />
    </div>
  )
}

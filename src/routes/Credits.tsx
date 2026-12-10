import { Link } from 'react-router-dom'
import { PageHeader } from '../components/page/PageHeader'
import { usePageTitle } from '../components/page/usePageTitle'
import { PAST_BOXES } from '../data/pastBoxes'
import './Credits.css'

export default function Credits() {
  usePageTitle('Credits')
  return <div className="page credits">
    <PageHeader title="Sources and licenses." lede="The sources behind the sample city photography, box, illustrations, and interactive design." />
    <section className="page__section" aria-labelledby="photo-credits"><h2 className="page__h2" id="photo-credits">City Photography</h2><ul className="credits__list">
      {PAST_BOXES.map(box => <li key={box.city}><h3>{box.city}</h3><p><a href={box.photo.source}>{box.photo.alt}</a> by {box.photo.author}, via Wikimedia Commons. <a href={box.photo.license.url}>{box.photo.license.name}</a>. Resized and converted to WebP; adapted copies retain the original license.</p></li>)}
    </ul></section>
    <section className="page__section" aria-labelledby="art-credits"><h2 className="page__h2" id="art-credits">The Box & Product Artwork</h2><ul className="credits__list">
      <li><h3>Wooden Box (retired Dec 2026)</h3><p>No longer shown on the site; kept here as a record. <a href="https://sketchfab.com/3d-models/wooden-box-fcfae1d44a6f4b75b5f393dd374f21bf">Wooden box</a> by PrafullSingh, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The existing Marlowby model was simplified, textured, animated, and rendered into still frames.</p></li>
      <li><h3>Sample Product Illustrations</h3><p>The matched red Marlowby carton and lid, plus four distinct goods for each of the six cities, were generated with OpenAI image generation for this student concept. They are not photographs of merchandise or evidence of a business partnership. Transparent artwork was separated into individual products and converted to WebP for the site.</p></li>
      <li><h3>Plans Splash Footage</h3><p>Short clips of Chicago, Austin, New York and Los Angeles from <a href="https://mixkit.co/free-stock-video/">Mixkit</a>, under the <a href="https://mixkit.co/license/#videoFree">Mixkit Stock Video Free License</a>. Cut, joined and tinted to the Marlowby red and cream.</p></li>
      <li><h3>Type</h3><p>Editorial type: Bodoni Moda and Manrope, under the SIL Open Font License. Supporting pages also use Charger Pro Extended (Jasper, Cannot Into Space Fonts) and Trueno (Julieta Ulanovsky), both under the SIL Open Font License; the license texts are in the project’s <code>src/assets/fonts/</code> folder.</p></li>
    </ul></section>
    <section className="page__section" aria-labelledby="design-credits"><h2 className="page__h2" id="design-credits">Design & Motion References</h2><p>Built in React with <a href="https://animejs.com/">Anime.js</a> scroll timelines and Motion transitions. AI use, documented: OpenAI Codex and Anthropic’s Claude Code assisted with implementation, the Flask demo API, tests and verification; Google Stitch produced a reference layout for the sign-in page, which was then rebuilt by hand in code. Ideas, direction and every decision were the team’s, and all AI output was reviewed before use.</p><ul className="credits__references">
      <li><a href="https://github.com/VoltAgent/awesome-design-md">VoltAgent’s awesome-design-md</a>: Clay design reference, MIT licensed.</li>
      <li><a href="https://reactbits.dev/animations/magnet">React Bits Magnet</a> by David Haz: magnetic buttons (adapted in src/components/references/, along with the carousel; the rest of the code is the team’s own). MIT + Commons Clause; license retained in the project.</li>
      <li><a href="https://ui.watermelon.sh/">Watermelon UI Carousel Slider</a>: MIT source adapted into the city gallery with directional transitions, drag rotation, and accessible controls.</li>
      <li><a href="https://en.manayerbamate.com/">MANA Yerba Maté</a>: oversized typography and product staging inspiration.</li>
      <li><a href="https://messenger.abeto.co/">Messenger by Abeto</a>: immersive visual storytelling inspiration.</li>
      <li><a href="https://cornrevolution.resn.global/">Corn Revolution by Resn</a>: full-screen object and chapter composition inspiration.</li>
      <li><a href="https://kokonutui.com/">Kokonut UI</a>: interaction reference; no copied component.</li>
      <li><a href="https://echarts.apache.org/">Apache ECharts</a>: reviewed for future data views; not bundled into these pages.</li>
    </ul></section>
    <div className="cta-band"><p className="cta-band__title">Keep Exploring.</p><div className="cta-band__actions"><Link className="btn btn--primary" to="/cities">Explore the Cities</Link><Link className="btn btn--ink" to="/plans">See the Plans</Link></div></div>
  </div>
}

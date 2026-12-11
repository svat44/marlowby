import{Link,useSearchParams}from'react-router-dom';
import{AnimatePresence,motion,useReducedMotion}from'motion/react';
import{usePageTitle}from'../components/page/usePageTitle';
import{WatermelonCarousel}from'../components/references/WatermelonCarousel';
import{PAST_BOXES}from'../data/pastBoxes';
import{CITY_ITEM_DETAILS}from'../data/cityItemDetails';
import{useKraftTheme}from'../components/page/useKraftTheme';
import'./Cities.css';
export default function Cities(){usePageTitle('Where to next?');useKraftTheme();const[city_query,set_city_query]=useSearchParams();const requested_city=PAST_BOXES.findIndex(box=>box.photo.file===city_query.get('city'));const city_index=requested_city<0?2:requested_city;const selected_city=PAST_BOXES[city_index];const reduce_motion=useReducedMotion();const open_product=city_query.has('detail')?Number(city_query.get('detail')):-1;const select_city=(next:number)=>set_city_query(previous=>{const updated=new URLSearchParams(previous);updated.set('city',PAST_BOXES[next].photo.file);updated.delete('detail');return updated;},{preventScrollReset:true});return<div className="city-editorial">
    <header className="city-editorial__header">
      <div><h1>Where to next?</h1></div>
      <p>A new city each month,<br/><em>sent to your door.</em></p>
    </header>
    <WatermelonCarousel cities={PAST_BOXES}index={city_index}onSelect={select_city}/>
    <section className="city-editorial__inside"aria-labelledby="city-inside">
      <div><h2 id="city-inside">Get a taste<br/>of <em>{selected_city.city}.</em></h2><p className="city-editorial__line">{selected_city.line}</p><Link className="editorial-button"to={`/experience?city=${selected_city.photo.file}`}>Try an unboxing ↗</Link></div>
      <ol className="city-contents">{selected_city.items.map((item,i)=><li key={item}>
        <button type="button"id={`contents-label-${i}`}aria-expanded={open_product===i}aria-controls={open_product===i?`contents-detail-${i}`:undefined}onClick={()=>set_city_query(previous=>{const next=new URLSearchParams(previous);if(open_product===i)next.delete('detail');else next.set('detail',String(i));return next;},{preventScrollReset:true})}><span>{item}</span><span aria-hidden="true">{open_product===i?'−':'+'}</span></button>
        <AnimatePresence initial={false}>{open_product===i&&<motion.div className="city-contents__detail"id={`contents-detail-${i}`}role="region"aria-labelledby={`contents-label-${i}`}initial={{transform:reduce_motion?'none':'translateY(-2px) scale(.99)'}}animate={{transform:'translateY(0) scale(1)'}}exit={{opacity:0,transition:{duration:0}}}transition={{duration:reduce_motion?0:.16,ease:[.16,1,.3,1]}}><p>{CITY_ITEM_DETAILS[selected_city.photo.file]?.[i]}</p></motion.div>}</AnimatePresence>
      </li>)}</ol>
    </section>
    <p className="editorial-note city-editorial__credit">Photo: <a href={selected_city.photo.source}>{selected_city.photo.author}</a> / <a href={selected_city.photo.license.url}>{selected_city.photo.license.name}</a>. Sample destinations and contents. <Link to="/credits">All credits</Link>.</p>
    <section className="city-editorial__end"><h2>Which city<br/><em>will you open first?</em></h2><Link className="editorial-button"to="/plans">Find your first box ↗</Link></section>
  </div>;}

"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowUpRight, House, Sprout } from "lucide-react";
const scenarios = [
  { id: "home", name: "At home", icon: House, image: "tower-backyard", width: 1512, height: 1040, title: "A little corner. A little greener.", text: "Imagine a soil-based vertical planter in a suitable sunny outdoor space. A compact way to explore growing herbs and leafy greens, close to everyday life.", note: "A backyard growing concept", alt: "AI-generated illustration of one white planter tower in a backyard, showing stacked plants in a small ground footprint." },
  { id: "farm", name: "On a small farm", icon: Sprout, image: "tower-farm", width: 1536, height: 1024, title: "Plant upwards. Think further.", text: "Imagine soil-based towers arranged across a small growing area, with space between them for light, access and care. A concept for exploring a different use of the land.", note: "A small-farm growing concept", alt: "AI-generated illustration of multiple white vertical planter towers arranged on a farm with paths between them." },
];
export function ConceptExplorer() {
  const [selected, setSelected] = useState(1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const scenario = scenarios[selected];
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") next = 1 - index;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 1;
    else return;
    event.preventDefault(); setSelected(next); buttons.current[next]?.focus();
  }
  return <div className="concept-explorer"><div className="concept-toolbar"><div className="scenario-tabs" role="tablist" aria-label="Explore growing spaces">{scenarios.map((item, index) => <button key={item.id} ref={node => { buttons.current[index] = node; }} id={`tab-${item.id}`} role="tab" aria-selected={selected === index} aria-controls="scenario-panel" tabIndex={selected === index ? 0 : -1} onKeyDown={event => handleKey(event, index)} onClick={() => setSelected(index)}><item.icon size={17} strokeWidth={1.6} />{item.name}</button>)}</div></div><div id="scenario-panel" role="tabpanel" aria-labelledby={`tab-${scenario.id}`} tabIndex={0}><figure className={`concept-image concept-image-${scenario.id}`}><img key={scenario.id} src={`/images/${scenario.image}-1536.webp`} srcSet={`/images/${scenario.image}-800.webp 800w, /images/${scenario.image}-1536.webp ${scenario.width}w`} sizes="(max-width: 760px) 94vw, 90vw" width={scenario.width} height={scenario.height} alt={scenario.alt} loading="lazy" /><span className="image-disclosure"><span className="disclosure-star" aria-hidden="true">✧</span> AI-generated concept · Not a real installation</span><figcaption>{scenario.note}</figcaption></figure><div className="scenario-description"><h3>{scenario.title}</h3><p>{scenario.text}</p><ArrowUpRight size={30} strokeWidth={1.2} aria-hidden="true" /></div></div><p className="concept-footnote">Illustrative spaces only. The images show the vision, not measured space savings or tested growing results.</p></div>;
}

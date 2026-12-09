/**
 * The phone's home-page background: a night route drawn with CSS only (no pictures, no 3D, nothing to download).
 * Every moving part is a transform or an opacity on its own layer, so the compositor does all the work and
 * scrolling is never held up. One tint per scene fades in as that scene's card arrives.
 */
const TINTS: Record<string, [a: string, b: string]> = {
  home: ['#ffb43a', '#3a4bff'], price: ['#19d3b0', '#2a62ff'], rider: ['#ff7a3a', '#c23aff'], areas: ['#3aa7ff', '#19d3b0'],
  handover: ['#ffcf4a', '#ff6a3a'], questions: ['#9a6bff', '#3aa7ff'], end: ['#ffb43a', '#ff5e8a'],
}
export default function PhoneTheme({ scene }: { scene: string }) {
  return (
    <div data-testid="phone-theme" data-scene={scene} className="phone-theme absolute inset-0 overflow-hidden">
      {Object.entries(TINTS).map(([name, [a, b]]) => (
        <div key={name} className={`phone-tint absolute inset-0 transition-opacity duration-700 ease-out ${name === scene ? 'opacity-100' : 'opacity-0'}`}
          style={{ background: `radial-gradient(60% 38% at 22% 18%, ${a}55, transparent 70%), radial-gradient(70% 42% at 85% 62%, ${b}50, transparent 72%)` }} />
      ))}
      <div className="phone-stars absolute inset-x-0 top-0 h-[140%]" />
      <div className="phone-road absolute inset-x-0 bottom-0 h-[46%]"><div className="phone-lane"><i className="phone-dashes" /></div></div>
      <div className="phone-city absolute inset-x-0 bottom-[45%] h-[16%]" />
      <div className="phone-glow absolute inset-x-0 bottom-[44%] h-[30%]" />
    </div>
  )
}

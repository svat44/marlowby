import { legInto } from '../../data/geo';
export function RouteLeg({ city, className = '' }: {
    city: string;
    className?: string;
}) {
    const leg = legInto(city);
    return (<div className={`route-leg ${className}`}>
      <svg className="route-leg__line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
        <line x1="2" y1="5" x2="98" y2="5" vectorEffect="non-scaling-stroke"/>
      </svg>
      <span className="route-leg__from" aria-hidden="true"/>
      <span className="route-leg__to" aria-hidden="true"/>
      <p className="route-leg__label">
        {leg ? `${leg.miles.toLocaleString('en-US')} miles from ${leg.from}` : 'First stop'}
      </p>
    </div>);
}

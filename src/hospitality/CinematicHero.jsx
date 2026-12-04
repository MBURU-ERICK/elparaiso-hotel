import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Action, EditorialImage } from './Frame';
import './cinematic.css';

export default function CinematicHero({ name, title, copy, image, secondImage, destinations, reserve, reserveLabel, discover, discoverLabel }) {
  const paired = Boolean(destinations);
  return <section className={`hr-cinema${paired ? ' hr-cinema--destinations' : ''}`} aria-labelledby="hospitality-hero-title">
    <div className="hr-cinema-inner">
      <div className="hr-cinema-copy">
        <p className="hr-cinema-name">{name}</p>
        <h1 id="hospitality-hero-title">{title}</h1>
        <p className="hr-cinema-intro">{copy}</p>
        <div className="hr-actions">
          <Action to={reserve} variant={paired ? 'primary' : 'light'}>{reserveLabel}</Action>
          <a className="hr-cinema-discover" href={discover}>{discoverLabel}<ArrowDown size={17} aria-hidden="true" /></a>
        </div>
      </div>
      {paired ? <div className="hr-cinema-diptych">
        {destinations.map((destination, index) => {
          const photograph = index === 0 ? image : secondImage;
          return <Link className="hr-cinema-stage" key={destination.to} to={destination.to}>
            {photograph && <EditorialImage image={photograph} priority={index === 0} sizes="(max-width: 640px) 50vw, (max-width: 900px) 46vw, 33vw" />}
            <span className="hr-cinema-caption">{destination.name}<ArrowUpRight size={16} aria-hidden="true" /></span>
          </Link>;
        })}
      </div> : <div className="hr-cinema-stage">
        {image && <EditorialImage image={image} priority sizes="(max-width: 760px) 100vw, 67vw" />}
      </div>}
    </div>
  </section>;
}

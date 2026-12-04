import { ArrowDown } from 'lucide-react';
import { Action, EditorialImage } from './Frame';
import './cinematic.css';

export default function CinematicHero({ name, title, copy, image, reserve, reserveLabel, discover, discoverLabel }) {
  return <section className="hr-cinema" aria-labelledby="hospitality-hero-title">
    <div className="hr-cinema-inner">
      <div className="hr-cinema-copy">
        <p className="hr-cinema-name">{name}</p>
        <h1 id="hospitality-hero-title">{title}</h1>
        <p className="hr-cinema-intro">{copy}</p>
        <div className="hr-actions">
          <Action to={reserve} variant="light">{reserveLabel}</Action>
          <a className="hr-cinema-discover" href={discover}>{discoverLabel}<ArrowDown size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <div className="hr-cinema-stage">
        {image && <EditorialImage image={image} priority sizes="(max-width: 760px) 100vw, 63vw" />}
      </div>
    </div>
  </section>;
}

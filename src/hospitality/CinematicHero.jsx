import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { Action } from './Frame';
import './cinematic.css';

const interval = 9000;

function HeroFrame({ scene, active, priority, onReady, onError }) {
  const { image } = scene;
  const imageElement = useRef(null);
  const checkCachedImage = useEffectEvent(() => {
    const element = imageElement.current;
    if (!element?.complete) return;
    if (element.naturalWidth) onReady();
    else onError();
  });
  useEffect(() => {
    // The prerendered image can finish loading before hydration attaches load handlers.
    checkCachedImage();
  }, [image.src]);
  return <picture>
    {image.portrait && <source media="(max-width: 620px)" srcSet={image.portrait} sizes="(max-width: 400px) 480px, 640px" />}
    <img ref={imageElement} className={active ? 'hr-cinema-frame is-current' : 'hr-cinema-frame'}
      src={image.src} srcSet={image.srcSet} sizes={image.srcSet ? '100vw' : undefined}
      style={image.position ? { objectPosition: image.position } : undefined}
      width={image.width} height={image.height} alt=""
      fetchPriority={priority ? 'high' : 'low'} decoding={priority ? undefined : 'async'}
      onLoad={onReady} onError={onError} />
  </picture>;
}

export default function CinematicHero({ name, scenes, reserve, reserveLabel, discover, discoverLabel, discoveryFirst = false }) {
  const hero = useRef(null);
  const [selected, setSelected] = useState(scenes[0].key);
  const [displayed, setDisplayed] = useState(scenes[0].key);
  const [loaded, setLoaded] = useState([]);
  const [failed, setFailed] = useState([]);
  const [allowed, setAllowed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const available = scenes.filter(scene => !failed.includes(scene.key));
  const index = Math.max(0, available.findIndex(scene => scene.key === selected));
  const current = available[index] || { ...scenes[0], image: undefined };
  const previous = available.find(scene => scene.key === displayed);
  const rotating = available.length > 1 && allowed && visible && !paused && !engaged;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const update = () => setAllowed(preference.matches && !document.hidden);
    update();
    preference.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    const observer = typeof IntersectionObserver !== 'undefined' && new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .25 });
    observer?.observe?.(hero.current);
    return () => {
      preference.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      observer?.disconnect?.();
    };
  }, []);

  const next = available[(index + 1) % available.length]?.key;
  useEffect(() => {
    if (!rotating || (current.image && !loaded.includes(current.key))) return;
    const timer = window.setTimeout(() => {
      setSelected(next);
      if (loaded.includes(next)) setDisplayed(next);
    }, interval);
    return () => window.clearTimeout(timer);
  }, [rotating, current.image, current.key, loaded, next]);

  function select(key) {
    setSelected(key);
    if (loaded.includes(key)) setDisplayed(key);
    setPaused(true);
  }

  const visibleScene = current.image && previous && !loaded.includes(current.key) ? previous : current;
  const frames = available.filter(scene => scene.image && (scene === current || loaded.includes(scene.key)));

  return <section ref={hero} className="hr-cinema" data-enter aria-label={name}
    aria-roledescription={available.length > 1 ? 'carousel' : undefined}
    data-photo={Boolean(visibleScene.image)} data-moving={rotating}
    onPointerEnter={event => { if (event.pointerType === 'mouse') setEngaged(true); }}
    onPointerLeave={() => setEngaged(false)}
    onFocusCapture={event => { if (!event.target.closest('.hr-cinema-controls')) setPaused(true); }}>
    <div className="hr-cinema-stage" aria-hidden="true">
      {frames.map(scene => <HeroFrame key={scene.key} scene={scene} active={scene.key === visibleScene.key}
        priority={scene.key === scenes[0].key}
        onReady={() => {
          setLoaded(keys => keys.includes(scene.key) ? keys : [...keys, scene.key]);
          if (scene.key === current.key) setDisplayed(scene.key);
        }}
        onError={() => setFailed(values => values.includes(scene.key) ? values : [...values, scene.key])} />)}
    </div>
    <div className="hr-wrap hr-cinema-inner">
      <div className="hr-cinema-copy">
        <p className="hr-cinema-name">{name}</p>
        <div key={visibleScene.key} className="hr-cinema-text" role="group" aria-roledescription="slide"
          aria-label={`${Math.max(0, available.indexOf(visibleScene)) + 1} of ${Math.max(1, available.length)}`}>
          <h1>{visibleScene.title}</h1>
          <p>{visibleScene.copy}</p>
        </div>
        <div className="hr-actions">
          {discoveryFirst && <Action to={discover} variant="light">{discoverLabel}</Action>}
          <Action to={reserve} variant={discoveryFirst ? "outline-light" : "light"}>{reserveLabel}</Action>
          {!discoveryFirst && <Action to={visibleScene.to || discover} variant="outline-light">{visibleScene.action || discoverLabel}</Action>}
        </div>
      </div>
      <div className="hr-cinema-footer">
        <a className="hr-cinema-discover" href={discover}><ArrowDown size={18} aria-hidden="true" /> <span className="hr-visually-hidden">{discoverLabel}</span></a>
        {available.length > 1 && <div className="hr-cinema-controls" role="group" aria-label="Featured scenes">
          {allowed && <button type="button" aria-label={paused ? 'Play slides' : 'Pause slides'} onClick={() => setPaused(value => !value)}>
            {paused ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
          </button>}
          <button type="button" aria-label="Previous slide" onClick={() => select(available[(index + available.length - 1) % available.length].key)}><ArrowLeft size={18} aria-hidden="true" /></button>
          <div className="hr-cinema-markers">
            {available.map((scene, position) => <button type="button" key={scene.key} aria-label={`Slide ${position + 1}: ${scene.title}`}
              aria-current={visibleScene.key === scene.key ? 'true' : undefined} onClick={() => select(scene.key)}>
              <span key={rotating ? 'playing' : 'still'} className="hr-cinema-track" />
            </button>)}
          </div>
          <button type="button" aria-label="Next slide" onClick={() => select(next)}><ArrowRight size={18} aria-hidden="true" /></button>
        </div>}
      </div>
    </div>
    <span className="hr-visually-hidden" role="status" aria-live={rotating ? 'off' : 'polite'}>
      {available.length > 1 && `${available.findIndex(scene => scene.key === visibleScene.key) + 1} of ${available.length}. ${visibleScene.title}`}
    </span>
  </section>;
}

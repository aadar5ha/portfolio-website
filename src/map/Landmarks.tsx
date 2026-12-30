import type { Checkpoint } from '../../cms/schema';

type CheckpointId = Checkpoint['id'];

/** Ink drawings lit from the upper left, each standing on y = 0 and about 110 units wide. Styled by .lm in map.css. */
const House = ({ x, y = 0, w = 20, h = 12, roof = 'r1' }: { x: number; y?: number; w?: number; h?: number; roof?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${w / 20} ${h / 12})`}>
    <path className="cast" d="M-9 1L1 1 13-3 22-1 12 5-6 4Z" />
    <path className="wall" d="M-11 0V-12L-5.500-19 0-12V0Z" /><path className="wall-s" d="M0 0L12-4V-15L0-12Z" />
    <path className={roof} d="M-5.500-19.500L6.500-23 14-14.500 1.500-11Z" /><path className="thin" d="M-13-10.500L-5.500-19.500" />
    <path className="dark" d="M-7.500 0V-6.500H-3.500V0Z" /><path className="lit" d="M4-5.500L7.500-6.600V-10L4-9ZM-7-9V-12.500H-4V-9Z" />
  </g>
);
const Flags = ({ d, pts }: { d: string; pts: [number, number][] }) => (
  <g><path className="thin" d={d} />{pts.map(([x, y], i) => <path key={i} className={['f1', 'f2', 'f3', 'f4'][i % 4]} d={`M${x} ${y}h5v5.5h-5Z`} />)}</g>
);

const drawings: Record<CheckpointId, React.ReactNode> = {
  // A resting place under a tree, with the first houses of a village and a signpost.
  about: <>
    <path className="ground" d="M-54 1C-30-3 28-3 56 1" />
    <House x={30} w={24} h={14} /><House x={48} y={3} w={17} h={10} roof="r2" />
    <path className="stone" d="M-36 1V-7H-2V1ZM-32-7V-12H-6V-7Z" /><path className="thin" d="M-28 1V-7M-19 1V-7M-10 1V-7M-24-7V-12M-14-7V-12" />
    <path className="wood" d="M-21-12C-20-22-22-26-24-32L-19-28-15-33C-17-25-17-20-16-12Z" />
    <path className="leaf" d="M-19-28C-31-24-41-30-38-39-42-48-32-56-25-52-20-61-7-58-6-50 4-49 5-37-2-33-6-27-14-26-19-28Z" />
    <path className="thin" d="M-31-40c3-3 6-3 9 0M-19-46c3-3 6-3 9 0M-14-36c2-2 5-2 7 0" />
    <path className="thin bold" d="M10 2V-20" /><path className="wall" d="M4-20H15L19-17 15-14H4Z" />
  </>,
  // A saw-tooth workshop with a chimney and water wheel.
  services: <>
    <path className="ground" d="M-54 1C-26-3 28-3 56 1" />
    <path className="cast" d="M-28 1H30L62-4 54 5-20 6Z" /><path className="wall" d="M-28 0V-20H30V0Z" /><path className="wall-s" d="M30 0L42-5V-24L30-20Z" /><path className="r1s" d="M34-20L17-36 29-41 46-25Z" />
    <path className="r1" d="M-31-20L-27-36-8-20ZM-8-20L-4-36 13-20ZM13-20L17-36 34-20Z" />
    <path className="stone" d="M20-30V-52H28V-27Z" /><path className="thin" d="M24-56c-4-5 3-7 0-12M29-58c-2-4 2-5 1-8" />
    <path className="dark" d="M-5 0V-13H6V0Z" /><path className="water lit-pane" d="M-22-14h9v6h-9ZM13-14h9v6h-9Z" /><path className="thin" d="M-17.500-14v6M17.500-14v6M-28-17.500H30" />
    <circle className="wheel" cx="-38" cy="-11" r="13" /><path className="thin" d="M-38-24V2M-51-11h26M-47-20l18 18M-29-20l-18 18" /><circle className="dark" cx="-38" cy="-11" r="2.200" />
    <path className="wood" d="M44 5V-1H58V5ZM46-1V-6H56V-1Z" />
  </>,
  // A construction site: a tower crane over a building that is still going up.
  projects: <>
    <path className="ground" d="M-60 3C-28-2 30-2 62 3" /><path className="cast" d="M-30 2H20L52-3 44 6-22 7Z" />
    <path className="wall-s" d="M16 0L27-4V-31L16-27ZM16-27" /><path className="glass-s" d="M18.500-4L24.500-6.200V-12L18.500-9.800ZM18.500-16L24.500-18.200V-24L18.500-21.800Z" />
    <path className="wall" d="M-30 0V-27H16V0Z" /><path className="glass lit-pane" d="M-26-3v-7h8v7ZM-14-3v-7h8v7ZM-2-3v-7h8v7ZM-26-16v-7h8v7ZM-14-16v-7h8v7ZM-2-16v-7h8v7Z" /><path className="thin" d="M-30-13.500H16" />
    <path className="stone" d="M-32-27H18L29-31V-34L18-30H-32ZM-32-42H6L15-45V-48L6-45H-32Z" /><path className="thin bold" d="M-29-30V-42M-17-30V-42M-5-30V-42M4-30V-42M12-31V-44" /><path className="thin" d="M-29-45v-8M-24-45v-6M-17-45v-8M-10-45v-6M-5-45v-8M1-45v-6" />
    <path className="thin" d="M-41 2V-44M-34 2V-44M-41-8h7M-41-20h7M-41-32h7M-41-43h7M-41-8l7-12M-41-20l7-12M-41-32l7-11" />
    <path className="crane" d="M36 2V-76M43 0V-76" /><path className="crane fine" d="M36 2L43-8 36-18 43-28 36-38 43-48 36-58 43-68" /><path className="crane" d="M-36-76H62M-30-76L39-88 58-76" /><path className="crane fine" d="M-36-76L-28-81H36M-28-76l6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5 6-5 6 5" />
    <path className="stone" d="M52-75H63V-65H52Z" /><path className="glass lit-pane" d="M33-75H44V-66H33Z" /><path className="thin" d="M-14-76V-62M-20-57L-14-62-8-57" /><path className="r1" d="M-23-57H-5V-53H-23Z" />
    <circle className="bulb nav-red" cx="39" cy="-90" r="3" />
    <path className="hazard" d="M-60 6V-1H-44V6ZM44 8V1H60V8Z" /><path className="dark" d="M-57 6l4-7h3l-4 7ZM-50 6l4-7h2v2l-3 5ZM47 8l4-7h3l-4 7ZM54 8l4-7h2v2l-3 5Z" /><path className="r1" d="M22 7L25-1 28 7ZM32 8L35 0 38 8Z" />
  </>,
  // Sagarmatha: the flag of Nepal on the summit, snow blowing off it, prayer flags and a base camp.
  credentials: <>
    <path className="plume far" d="M0-2C26-24 60-20 96-36 78-14 48-2 6 8Z" /><path className="plume" d="M0 0C22-14 44-10 72-20 56-4 34 4 6 10Z" />
    <path className="thin bold" d="M0 2V-42" /><path className="flag-blue" d="M0-43L21-30H8L21-15H0Z" /><path className="flag-red" d="M2-39.500L15-31.800H4L15.500-17H2Z" /><circle className="flag-white" cx="6" cy="-33.500" r="1.800" /><circle className="flag-white" cx="6.500" cy="-21.500" r="2.400" />
    <Flags d="M0-24Q-28 14-62 44" pts={[[-14, -5], [-24, 8], [-36, 21], [-48, 32]]} />
    <path className="hazard" d="M140 262L150 246 164 262Z" /><path className="r1" d="M166 266L176 250 190 266Z" /><path className="dark" d="M148 262l3-9 4 9ZM174 266l3-9 4 9Z" />
  </>,
  // A bank with a columned front, and its glass office tower behind.
  documents: <>
    <path className="ground" d="M-58 2C-28-3 30-3 60 2" /><path className="cast" d="M-40 2H42L66-4 56 5-30 7Z" />
    <path className="glass" d="M4-8V-84H32V-8Z" /><path className="glass-s" d="M32-8V-84L44-80V-10Z" /><path className="stone" d="M2-84H33L45-80V-84L34-88H4Z" /><path className="thin" d="M18-88V-98" /><circle className="bulb nav-red b1" cx="18" cy="-99" r="2.600" />
    <path className="thin" d="M11-84V-40M18-84V-40M25-84V-40M4-76H32L44-73M4-67H32L44-64.500M4-58H32L44-56M4-49H32L44-47.500M32-40L44-39M32-30L44-29.500M32-20L44-20" />
    <path className="lit" d="M5-75h5v7h-5ZM19-66h5v7h-5ZM26-75h5v7h-5ZM12-57h5v7h-5ZM26-48h5v7h-5ZM5-48h5v7h-5Z" />
    <path className="stone" d="M-46 2V-2H38V2ZM-42-2V-6H34V-2Z" /><path className="wall-s" d="M-38-6V-32H30V-6Z" /><path className="glass lit-pane" d="M-26-6V-24H-20V-6ZM12-6V-24H18V-6Z" /><path className="dark" d="M-9-6V-25H1V-6Z" />
    <path className="wall" d="M-38-6V-32H-31V-6ZM-19-6V-32H-12V-6ZM4-6V-32H11V-6ZM23-6V-32H30V-6Z" /><path className="thin" d="M-34.500-8V-30M-15.500-8V-30M7.500-8V-30M26.500-8V-30" />
    <path className="stone" d="M-42-32V-37H34V-32Z" /><path className="wall" d="M-44-37L-4-55 36-37Z" /><path className="r2" d="M-47-36L-4-56 39-36 36-40-4-60-44-40Z" /><circle className="gold" cx="-4" cy="-44" r="5" /><path className="thin" d="M-4-47V-41M-6-45.500h3.500M-5.500-42.500H-2" />
    <path className="leaf" d="M-54 1c-4-7 0-15 3-19 4 4 7 12 3 19ZM50 2c-4-6 0-13 3-17 4 4 6 11 3 17Z" />
  </>,
  // A signal station: a broadcast tower, a dish, and a post office with an envelope over the door.
  contact: <>
    <path className="ground" d="M-58 2C-28-3 30-3 60 2" /><path className="cast" d="M-26 2H30L58-4 48 5-18 7Z" />
    <path className="signal" d="M-46-78a9 9 0 0 1 0-13M-52-73a17 17 0 0 1 0-23M-30-78a9 9 0 0 0 0-13M-24-73a17 17 0 0 0 0-23" />
    <path className="thin bold" d="M-48 2L-38-80-28 2M-38-80V-88" /><path className="thin" d="M-47-8H-29L-45-26H-31L-43-44H-33L-41-60H-35M-29-8L-45-26M-31-26L-43-44M-33-44L-41-60M-47-8L-31-26M-45-26L-33-44" /><circle className="bulb nav-red" cx="-38" cy="-86" r="3.400" />
    <path className="wall-s" d="M26 0L38-5V-31L26-27Z" /><path className="wall" d="M-20 0V-27H26V0Z" /><path className="r2" d="M-23-27H27L40-31 34-36H-16Z" />
    <path className="glass lit-pane" d="M-16-4V-13H-6V-4ZM12-4V-13H22V-4Z" /><path className="dark" d="M-1 0V-13H8V0Z" />
    <path className="r1" d="M-9-47H15V-31H-9Z" /><path className="wall" d="M-7-45H13V-33H-7Z" /><path className="thin bold" d="M-7-45L3-37.500 13-45" />
    <path className="thin bold" d="M31-34L33-44" /><path className="wall" d="M21-55C20-43 32-36 43-40Z" /><path className="glass" d="M21-55C27-57 44-46 43-40 37-39 22-49 21-55Z" /><path className="thin" d="M32-47L40-56" /><circle className="gold" cx="40.500" cy="-56.500" r="2.400" />
    <path className="r1" d="M46 6V-8a5 5 0 0 1 10 0V6Z" /><path className="dark" d="M48-7h6v2h-6Z" />
  </>,
};

export const LandmarkArt = ({ id }: { id: CheckpointId }) => <g className="lm">{drawings[id]}</g>;

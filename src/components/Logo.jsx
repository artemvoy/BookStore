import sign from '../assets/sign.svg';

// Owl sign above the sign-in / sign-up forms (90×55 in the mockup).
export default function Logo({ size = 90 }) {
  return <img className="logo" src={sign} width={size} height={Math.round((size * 55) / 90)} alt="" aria-hidden="true" />;
}

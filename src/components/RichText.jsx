// Plain text where **…** parts are shown in bold (promotion texts).
export default function RichText({ text }) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));
}

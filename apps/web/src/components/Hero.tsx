import { ArrowRight, RadioTower, Mountain, Users, Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from './ui/button'
const contours = Array.from({ length: 34 }, (_, i) => {
  const r = i / 33
  return (
    Array.from({ length: 97 }, (_, j) => {
      const t = (j * Math.PI) / 48
      const ripple =
        Math.sin(6 * t + r * 2) * 0.07 +
        Math.cos(9 * t - r) * 0.04 +
        Math.sin(3 * t + r) * 0.13 +
        Math.sin(21 * t) * 0.016
      const radius = (18 + 285 * r * r) * (1 + ripple)
      return (
        (j ? 'L' : 'M') +
        (349 + radius * Math.cos(t)).toFixed(1) +
        ' ' +
        (75 + 117 * r + radius * 0.31 * Math.sin(t) + ripple * 24).toFixed(1)
      )
    }).join('') + 'Z'
  )
})
export function Hero() {
  return (
    <section className="hero isolate relative overflow-hidden rounded-3xl bg-slate-950 text-white shadow-md">
      <svg
        aria-hidden="true"
        className="absolute -z-10 h-full right-[-16%] sm:right-[-13%] xl:right-[-2%] top-0 opacity-45 sm:opacity-100"
        viewBox="0 0 620 260"
        fill="none"
      >
        <defs>
          <pattern id="grid" width="35" height="35" patternUnits="userSpaceOnUse">
            <path d="M35 0H0V35" stroke="#93e6fa" opacity=".19" />
          </pattern>
          <radialGradient id="glow">
            <stop stopColor="#ff6a25" stopOpacity=".7" />
            <stop offset="1" stopColor="#fc561e" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ridge" x2="0" y2="1">
            <stop stopColor="#ed5422" />
            <stop offset=".55" stopColor="#402c38" />
            <stop offset="1" stopColor="#13263c" />
          </linearGradient>
        </defs>
        <path fill="url(#grid)" d="M0 0h620v260H0z" />
        <g opacity=".28" stroke="#6baeb8" strokeWidth=".7">
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              transform={'translate(' + i * 5 + ' ' + i * 4 + ')'}
              d="M0 165Q58 230 181 121T412 14T640 -25 M317 268Q396 214 445 123T637 67"
            />
          ))}
        </g>
        <g transform="translate(349 75)">
          {[55, 93, 135, 182].map((r) => (
            <circle key={r} r={r} stroke="#72e7dd" strokeDasharray="3 5" opacity=".38" />
          ))}
          {[0, 1.5, 3].map((d) => (
            <circle
              key={d}
              r="46"
              className="wave"
              stroke="#50f6e3"
              style={{ animationDelay: -d + 's' }}
            />
          ))}
        </g>
        <path
          d="M56 218 198 167 349 75 478 153 557 94M198 167 438 211 478 153"
          stroke="#81eee7"
          strokeDasharray="4 5"
        />
        <path d={contours.at(-1)} fill="url(#ridge)" />
        {contours.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={i < 22 ? '#ff9c60' : '#63d8d5'}
            strokeOpacity={0.99 - i * 0.019}
            strokeWidth={i % 5 === 0 ? 1.8 : 0.85}
          />
        ))}
        <circle cx="349" cy="75" r="86" fill="url(#glow)" />
        <circle cx="349" cy="75" r="8" fill="#ff6b29" stroke="white" strokeWidth="3" />
        {[
          [198, 167],
          [478, 153],
          [557, 94],
          [438, 211],
        ].map(([x, y]) => (
          <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
            <circle r="15" fill="#42ebd8" opacity=".2" />
            <circle r="5" fill="#20daca" stroke="#d9fffb" strokeWidth="2" />
          </g>
        ))}
        <g transform="translate(506 40)" stroke="#92f9ec" strokeLinecap="round" strokeWidth="2">
          <path d="M-7 18 0-3 7 18M-4 10H4M5-8Q12-3 5 2M9-12Q20-3 9 6M-5-8Q-12-3-5 2M-9-12Q-20-3-9 6" />
          <circle cy="-3" r="2" />
        </g>
      </svg>
      <div className="hero-copy p-5 sm:p-7 xl:p-8">
        <h2 className="text-[24px] sm:text-[29px] xl:text-[32px] tracking-[-.04em] leading-[1.22] mt-3 font-extrabold">
          Petakan siapa yang terpapar,
          <br />
          <span className="text-orange-300">jangkau mereka tanpa internet.</span>
        </h2>
        <div className="row text-[11px] sm:text-xs text-slate-200 mt-4">
          <Mountain size={15} /> MAGMA <ArrowRight size={13} />
          <Users size={15} /> Terpapar <ArrowRight size={13} />
          <RadioTower size={15} /> Jangkau
        </div>
        <div className="row mt-5">
          <Button asChild className="bg-orange-700 hover:bg-orange-800 rounded-xl font-semibold">
            <Link reloadDocument to="/?demo=1">
              <Play />
              Mulai demo
            </Link>
          </Button>
          <Button asChild variant="ghost" className="hover:bg-white/10 hover:text-white">
            <Link to="/peta">
              Buka peta <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}

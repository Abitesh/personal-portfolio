import Image from 'next/image';
import type { VisualAsset } from '@/content/volleyball-world';
import styles from './volleyball-experience.module.css';

export function SportsImage({ asset }: { asset: VisualAsset }) {
  return <Image fill unoptimized src={asset.src} alt={asset.alt} sizes="(max-width: 820px) 100vw, 60vw" style={{ objectFit: asset.fit ?? 'contain', objectPosition: asset.position ?? 'center', transform: `scale(${asset.scale ?? 1})` }} />;
}
// Original geometric studies, not likenesses or official character artwork.
export function AthleteStandIn({ pose = 'standing' }: { pose?: 'standing' | 'spike' | 'left' | 'right' | 'serve' | 'receive' | 'set' | 'block' | 'dig' }) {
  if (pose === 'left' || pose === 'right') return <svg aria-hidden="true" viewBox="0 0 260 360" className={styles.athlete}>
    <g transform={pose === 'right' ? 'translate(260 0) scale(-1 1)' : undefined} fill="currentColor"><path d="M20 360 34 247 88 210 90 178 66 158 58 111 65 69 98 39 144 31 184 56 200 103 189 129 216 145 190 153 183 178 156 190 156 217 218 249 248 360Z" opacity=".88"/><path d="M33 251 91 210 126 235 156 217 218 249 248 360H20Z" opacity=".43"/><path d="M93 211 126 235 156 217" fill="none" stroke="#f5ead7" strokeWidth="3" opacity=".6"/></g>
  </svg>;
  const action = {
    serve: { head:[151,112], body:'M131 139 170 136 193 213 155 254 116 223Z', arms:'M136 146 82 90 98 29 M166 148 220 168 243 118', legs:'M141 237 94 304 64 390 M165 241 211 302 237 372', ball:[98,19] },
    receive: { head:[127,156], body:'M109 184 148 179 190 245 152 278 100 246Z', arms:'M120 194 161 235 231 223 M147 196 182 236 231 223', legs:'M135 263 73 304 36 376 M166 269 230 307 250 382', ball:[258,213] },
    set: { head:[150,122], body:'M127 150 173 150 188 233 150 259 113 233Z', arms:'M131 161 98 112 127 65 M169 161 202 112 174 65', legs:'M136 247 110 310 82 385 M164 247 191 310 218 385', ball:[150,44] },
    block: { head:[150,112], body:'M124 140 176 140 190 226 150 251 110 226Z', arms:'M128 151 108 85 105 20 M172 151 192 85 195 20', legs:'M133 241 120 309 109 384 M167 241 180 309 191 384', ball:[150,18] },
    dig: { head:[215,249], body:'M188 245 157 215 90 247 72 276 126 294Z', arms:'M187 261 226 295 276 282 M200 264 240 300 276 282', legs:'M104 274 53 282 16 324 M118 288 86 332 42 356', ball:[282,261] },
  } as const;
  if (pose in action) {
    const item=action[pose as keyof typeof action];
    return <svg aria-hidden="true" viewBox="0 0 300 420" className={styles.athlete}><g fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><circle cx={item.head[0]} cy={item.head[1]} r="23"/><path d={item.arms} strokeWidth="23" fill="none"/><path d={item.legs} strokeWidth="29" fill="none"/><path d={item.body} fill="#e99b51" strokeWidth="4"/><circle cx={item.ball[0]} cy={item.ball[1]} r="15" fill="#e8b866" stroke="#1b2937" strokeWidth="2"/></g></svg>;
  }
  return <svg aria-hidden="true" viewBox="0 0 300 420" className={styles.athlete}>
    {pose === 'spike' ? <g fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><circle cx="162" cy="119" r="24"/><path d="M138 144 174 138 197 205 170 252 119 229 115 189Z"/><path d="M139 153 83 103 118 47 M177 151 222 103 245 27" strokeWidth="24" fill="none"/><path d="M148 230 84 290 53 361 M166 239 209 308 262 330" strokeWidth="29" fill="none"/><path d="M45 360 22 375 58 380 66 360 M260 322 284 333 273 348 252 335" strokeWidth="6"/><circle cx="252" cy="20" r="16" fill="#e8b866" stroke="none"/><path d="M130 163 181 152 192 204 166 241 122 224Z" fill="#f47721" stroke="none" opacity=".7"/></g> : <g fill="currentColor"><circle cx="150" cy="49" r="30"/><path d="M124 84 176 84 211 107 229 218 206 225 185 146 184 247 174 382 194 400 153 400 148 264 141 400 99 400 123 382 114 247 115 146 94 225 71 218 89 107Z"/><path d="M124 85 150 104 176 85 201 106 185 154 184 219 115 219 115 154 99 106Z" fill="#e99b51" opacity=".58"/><path d="M115 219H184L181 260H119Z" fill="#17283c" opacity=".7"/></g>}
  </svg>;
}
export function CourtDrawing({ perspective = false }: { perspective?: boolean }) {
  if (perspective) return <svg viewBox="0 0 1000 580" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={styles.courtStill}>
    <rect width="1000" height="580" fill="#263947"/><rect width="1000" height="216" fill="#1b2937"/><path d="M0 580 330 216H670L1000 580Z" fill="#b36c35"/><path d="M75 540 365 237H635L925 540Z M220 390H780 M300 310H700" fill="none" stroke="#fff0cd" strokeWidth="4"/>
    <path d="M197 360V105 M803 360V105 M197 135H803V255H197Z" stroke="#f0e7d6" strokeWidth="4" fill="none"/>{Array.from({length:24},(_,i)=><path key={i} d={`M${197+i*26} 135V255`} stroke="#f0e7d6" strokeWidth="1" opacity=".45"/>)}{Array.from({length:7},(_,i)=><path key={i} d={`M197 ${135+i*20}H803`} stroke="#f0e7d6" strokeWidth="1" opacity=".45"/>)}
    <path d="M0 65H1000 M0 85H1000" stroke="#a9c1c7" opacity=".4" strokeWidth="3"/><path d="M330 216 500 580 670 216" stroke="#e3bc8f" opacity=".2" fill="none"/>
  </svg>;
  return <svg viewBox="0 0 90 180" aria-hidden="true" className={styles.overhead}>
    <rect width="90" height="180" fill="#d79b61"/>{Array.from({length:18},(_,i)=><path key={i} d={`M${i*5} 0V180`} stroke="#a86d3e" strokeWidth=".2" opacity=".38"/>)}<rect x=".4" y=".4" width="89.2" height="179.2" fill="none" stroke="#fff6df" strokeWidth=".8"/><path d="M0 60H90 M0 120H90" stroke="#fff6df" strokeWidth=".65"/><path d="M0 90H90" stroke="#15283a" strokeWidth="1.8"/><path d="M0 90H90" stroke="#fff6df" strokeWidth=".8" strokeDasharray="1 1"/>
  </svg>;
}

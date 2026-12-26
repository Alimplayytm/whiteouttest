// The HUD is drawn at device resolution, including on high-density phones.
const paths: Record<string,string> = {
  people:`<circle cx="32" cy="21" r="13"/><path d="M7 56v-7q3-15 25-15t25 15v7z"/><path opacity=".75" d="M16 12a11 11 0 0 0-5 21Q1 35 1 50h4q0-12 16-17-10-9-5-21m32 0a11 11 0 0 1 5 21q10 2 10 17h-4q0-12-16-17 10-9 5-21"/>`,
  power:`<path d="m6 22 6-14 9-4 12 3 2 7-11 5-5-3-3 15q8-10 21-1 15-11 25 3l-5 17Q21 65 6 46z"/><path fill="#5394ba" d="M17 39q6-10 16-5 10 6 20 1-7 11-21 7z"/>`,
  wood:`<g stroke="#713717" stroke-width="2.4" stroke-linejoin="round"><path fill="url(#oak)" d="m6 35 25-16 12 14-22 20zm19 5 24-19 10 15-23 19zM11 22 38 6q14 1 11 15L25 36z"/>
    <path d="m24 24 20-13M37 43l18-14" stroke="#ffe0a6"/><g fill="#ffc16c"><circle cx="15" cy="43" r="10"/><circle cx="34" cy="46" r="10"/><circle cx="20" cy="29" r="10"/></g>
    <path d="M17 42a4 4 0 1 1-4-3m19 5a4 4 0 1 1 0 4M17 28a4 4 0 1 1 3 5" fill="none" stroke="#ad5227"/></g>`,
  coal:`<path fill="#182031" stroke="#a9c5e0" stroke-width="2" d="m1 42 13-27 21-9 18 13 10 27-21 10-26-1z"/><path fill="#586380" d="m15 16 19-9 18 13-23 5zm-1 14 17 4-13 18L4 43zm31-1 10-5 6 20-15-9z"/><path fill="#a9b5ca" d="m16 16 16-6-4 11zM8 41l6-9 10 3z"/>`,
  fish:`<g transform="rotate(-26 32 32)" stroke-linejoin="round"><path fill="#48bbf1" stroke="#e1faff" stroke-width="3" d="M4 20 17 29Q44 3 62 32 44 61 17 35L4 45z"/><path fill="#d2f3ff" d="M36 16l-9-5-5 12zm6 32-14 5-5-11zm-20-13q16 13 37-3z"/><circle fill="#243952" r="4" cx="49" cy="29"/></g>`,
  plus:`<path fill="#5cf02f" stroke="#245f26" stroke-width="2" d="M21 4h22v18h17v21H43v17H21V43H4V22h17z"/>`,
  gear:`<path fill-rule="evenodd" d="m26 3 12 0 2 7 6 3 8-2 6 10-6 6 1 9 6 6-7 10-8-2-6 3-2 8H26l-3-8-7-3-7 2-6-10 6-6v-9l-6-6 6-10 8 2 6-3zM32 19a13 13 0 1 0 .1 0"/>`,
  center:`<g fill="none" stroke="currentColor" stroke-width="5"><circle cx="32" cy="32" r="20"/><path d="M32 1v18m0 26v18M1 32h18m26 0h18"/></g><circle cx="32" cy="32" r="6"/>`,
  cart:`<path d="M2 7h12l9 34h27l9-24H17M21 31h30M31 12v28m12-28v28" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="27" cy="51" r="5"/><circle cx="47" cy="51" r="5"/>`,
  rank:`<path d="M3 19 15 6h34l12 13-8 26-21 14-21-14z" fill="url(#gold)" stroke="#fff1ba" stroke-width="2"/><path d="M16 20h9l7 16 8-16h9L36 45h-8z" fill="#84411b"/>`,
  mail:`<path d="M4 15h56L32 35zM4 21l26 19h4l26-19v29H4z"/>`,
  scales:`<path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" d="M32 6v47M17 55h30M11 16h42M13 16 3 37h20zm38 0L41 37h20z"/><path d="M1 37h24q-12 17-24 0m38 0h24q-12 17-24 0"/><circle cx="32" cy="16" r="6"/>`,
  swords:`<path d="m5 3 15 4 34 39-7 7L8 18zm33 49 14-15 4 5-14 14zm11 1 5-5 8 8-5 6zM59 3l-15 4-10 12 10 9 12-10zM23 33l9 9-15 12-7-7zM8 42l5-5 14 15-5 4zm-6 14 8-8 5 5-8 9z"/>`,
  heroes:`<path d="M4 44 1 14l10 9q21-29 42 0l10-9-4 30-7-3 1-12-10-1-11 4-11-4-10 1 1 12zM13 44l9-2 10 5 10-5 9 2-8 12H21z"/><path fill-rule="evenodd" d="M21 45a9 9 0 1 1 0-18 9 9 0 1 1 0 18zm0-4a5 5 0 1 0-.1 0M43 45a9 9 0 1 1 0-18 9 9 0 1 1 0 18zm0-4a5 5 0 1 0-.1 0"/>`,
  sack:`<path d="m21 19-8-11 10 2 9-7 9 7 10-2-8 11zM22 22h20v4H22zm-1 7h22Q73 61 39 59H18Q-7 57 21 29z"/><path d="m33 31-4 9 4 12 3-12z" opacity=".25" fill="#315881"/>`,
  shop:`<path d="M11 6h42l8 17H3zm-8 20h10a5 6 0 0 1-10 0m14 0h12a6 6 0 0 1-12 0m17 0h12a6 6 0 0 1-12 0m16 0h11a5.5 6 0 0 1-11 0M9 35h6v17h14V35h21v17h5V35h2v23H9z"/><path d="m19 7-4 15M32 7v15M45 7l4 15" stroke="#54759b" stroke-width="2.6"/>`,
  banner:`<path fill-rule="evenodd" d="M2 6h60v6H2zm8 10h44v32L32 61 10 48zm22 5-4 9-10 1 7 7-1 10 8-6 9 6-2-10 7-7-10-1z"/>`,
  world:`<g stroke-linejoin="round"><path fill="#394766" stroke="#fff9d8" stroke-width="6" d="m5 12 17 7 21-8 14 7 6 41-20-5-20 8-21-7z"/>
    <path fill="url(#gold)" d="m8 10 15 6 19-9 15 8 5 38-20-5-20 8-20-8z"/><path fill="#88b9d1" d="m10 15 14 7 17-9 13 5 4 29-17-6-19 9-16-5z"/>
    <path fill="#336caa" d="m24 22 17-9v28l-19 9z"/><path fill="#d8effc" d="m7 39 10-10 10 10 6-8 8 2 12-10 5 24-17-6-19 9-16-5z"/>
    <path fill="url(#gold)" stroke="#945126" stroke-width="1.5" d="M51 15Q52 2 39 1 27 1 27 14q0 8 13 20 11-12 11-19"/><circle cx="39" cy="13" r="5" fill="#ad5319"/><circle cx="39" cy="12" r="4" fill="white"/></g>`,
  base:`<path fill="#fff" stroke="#284672" stroke-width="4" d="M7 28 32 4l25 24v30H8z"/><path fill="url(#oak)" d="M11 28 32 9l21 19v27H11z"/><path fill="#5c98d5" stroke="white" stroke-width="5" d="M2 31 32 3l30 28-5 7-25-20L7 38z"/><path fill="#ffdb57" d="M15 34h10v10H15zm14-4h14v26H29z"/>`,
  scroll:`<g transform="rotate(13 32 32)" stroke-linejoin="round"><path d="M10 5q-9 4-4 13h8v28h34V15H20" fill="#a76836" stroke="#fbf8dc" stroke-width="3"/>
    <path d="M11 5h40q9 0 7 11-7 10-5 34 0 9-7 9H12Q7 46 14 31 22 7 11 5" fill="url(#paper)" stroke="#855737" stroke-width="2"/>
    <path d="M47 58H6q-5-6 0-13h37q-5 11 4 13" fill="url(#gold)" stroke="#ad6b35" stroke-width="2"/>
    <path fill="none" stroke="#b37b44" stroke-width="3" d="M24 18h23M22 24h18m-20 7h23m-24 7h12"/><path fill="none" stroke="#fff1b1" stroke-width="2" d="M15 5h35q6 0 7 5M6 45h35"/></g>`,
  tasks:`<g transform="rotate(10 32 32)"><rect x="10" y="7" width="46" height="55" rx="6" fill="#a76b27" stroke="#fff2b2" stroke-width="2"/><rect x="13" y="9" width="38" height="48" rx="2" fill="url(#paper)"/><path d="M18 18v-8h8A7 7 0 0 1 39 9h6v9z" fill="#49647e" stroke="#fffcda" stroke-width="2"/><path d="m19 32 9 9 16-16" fill="none" stroke="#48a037" stroke-linejoin="round" stroke-width="7"/><path stroke="#b3986b" stroke-width="3" d="M22 49h17"/></g>`,
  gift:`<g stroke-linejoin="round"><path fill="#d62630" stroke="#fff9c1" stroke-width="3" d="m6 18 15-3C2-2 33-1 32 16 33-1 62 0 44 15l14 3-3 35-24 9-22-9z"/>
    <path fill="#f84038" d="m6 21 26 6v33L9 52z"/><path fill="#a4192c" d="M32 23 57 20l-1 33-24 7z"/><path fill="url(#gold)" d="M4 15h56v17L32 38 4 32z"/>
    <path d="m5 19 27 5 27-5M31 26v33" stroke="#fff6a8" stroke-width="2" fill="none"/><path fill="#ffbf35" d="M17 21h7v36l-7-2zm24-1h7v36l-7 2z"/>
    <path fill="none" stroke="#ffe16f" stroke-width="5" d="M32 19C9 17 8-5 32 15 48-5 59 12 32 19"/><path fill="#fffdca" d="M32 11 39 17 32 25 25 17z"/></g>`,
  compass:`<circle cx="29" cy="28" r="23" fill="url(#sea)" stroke="#fefbde" stroke-width="3"/><circle cx="29" cy="28" r="19" fill="none" stroke="#c5e5f4" stroke-width="2" stroke-dasharray="2,6"/>
    <path d="m44 40 14 10q5 7-4 10L40 45z" fill="url(#oak)" stroke="#ffe1a0" stroke-width="2"/><path d="M5 54 21 22 51 3 36 34z" fill="url(#gold)" stroke="#fff" stroke-width="2"/><path d="m6 52 22-25 8 7z" fill="#7ea8db"/><path d="m28 27 23-24-15 31z" fill="#e36b2b"/><circle cx="28" cy="28" r="5" fill="#203f73"/>`,
  night:`<path d="M10 22a26 26 0 1 1 7 30L3 54l5-14z" fill="url(#sea)" stroke="#f5fdff" stroke-width="3"/>
    <path fill="url(#gold)" d="M35 9a22 22 0 1 0 19 30A19 19 0 0 1 35 9"/><path d="m44 9 3 9 8 2-8 3-3 8-3-8-8-3 8-2zm-27 25 2 5 6 2-6 2-2 6-2-6-5-2 5-2z"/>`,
  fast:`<circle cx="33" cy="34" r="25" fill="#bc4e34" stroke="#fff4b6" stroke-width="3"/><circle cx="33" cy="34" r="21" fill="url(#oak)" stroke="#f38942" stroke-width="3"/>
    <path d="M7 22h15l8 13-14 13H3l14-13zm19 0h15l9 13-15 13H22l14-13z" fill="url(#gold)" stroke="white" stroke-width="2"/><path fill="#ffec94" d="M27 8V2h15v6z"/>`,
  bag:`<path d="M8 26q0-18 26-18t22 22v23H5z" fill="url(#oak)" stroke="#72412b" stroke-width="3"/><path d="m7 21 9-12 13-6L48 7l6 9-15 14H11z" fill="#5dc8fb" stroke="#144d82" stroke-width="2"/>
    <path d="m12 18 17-9 11 6-13 9zm22 6 10-13 6 5-10 9z" fill="#c6faff"/><path d="M8 26h46v10H8zm18 0h8v27h-8z" fill="url(#gold)"/><rect x="23" y="30" width="14" height="10" rx="2" fill="#aa622e"/>`,
  hammer:`<path d="m8 53 33-33 6 6-33 33z" fill="url(#oak)" stroke="#ffe095" stroke-width="3"/><path d="M19 11 31 3l16 9 2 7 11 9-12 12-8-10-7-1z" fill="url(#paper)" stroke="#667689" stroke-width="2"/>`,
}
function portrait(n:number){
  const hair=['#55342a','#9b441e','#573c2b'][n]
  return `<rect width="64" height="64" fill="url(#sky)"/>
    <path d="M-5 72Q0 45 32 45T69 72" fill="${['#314e77','#b83825','#2d7896'][n]}"/>
    <path d="M2 59 7 47 20 43l12 13 12-13 15 5 5 14-21-4-6 6H21z" fill="url(#fur)"/>
    <path d="m20 40 2 13 10 6 10-7 1-14z" fill="#b56641"/>
    <path d="M12 30q-5-8 3-7Q13 4 33 4t17 21q8-5 3 8l-4 3-2 8-12 9h-8L15 41z" fill="url(#face)" stroke="#784936" stroke-width="1.3"/>
    <path d="m15 28 14 2-2 5-9-1zm19 1 13-2-2 7-9 1z" fill="#fff7d9"/>
    <path d="M19 28h6v6h-6zm17 0h6v6h-6z" fill="#295370"/><path d="m13 24 14 1 3 5-11-3-4 1zm20 6 3-5 12-3-1 4z" fill="#492c26"/>
    <path d="m30 30-4 8 6 2m-8 3 7 1 6-2" stroke="#9e553d" fill="none" stroke-width="1.6"/>
    ${n===0?`<path fill="${hair}" d="M12 30 6 17 10 8l7 1L12 3l13 2 8-6 18 5 5 7-3 16-6-2-4-12-10 7 1-5-17 6-1 11z"/>
    <path fill="#986244" d="m10 12 10 2-3-7 9 3 6-7 12 1-13 3-7 7 2-3-8 6z"/>`:
    `<path d="M10 24Q7 2 29 3t25 22l-5 11-3-13-31-1-1 15z" fill="${hair}"/><path d="M6 20q4-22 28-20 23 3 24 23" fill="${n===1?'#e34223':'#224262'}"/>
    <path d="M3 16q30-8 57 2l-3 8q-28-8-51 0z" fill="url(#fur)"/>`}
    ${n===1?`<path d="M13 31q9 11 17 8 13-3 19-10l-2 15-13 12-9-1-10-13z" fill="#a4421e"/><path d="M24 43h14l-2 3H25z"/>`:''}
    ${n===2?`<rect x="9" y="9" width="46" height="14" rx="6" fill="url(#sea)" stroke="#111e36" stroke-width="3"/><path d="m13 18 8-6m10 0v9m6-4 5-5" stroke="#fff" stroke-width="2"/>`:''}`
}
const gradients = {
  oak:['#f5b253','#af5928','#632c19'],gold:['#fffec3','#ffda4f','#e58618'],sea:['#6ec7fc','#3385c6','#134580'],
  paper:['#ffda89','#fffcdb','#ebbe76'],face:['#ffcd90','#ffdfb5','#cf7855'],sky:['#e4faff','#89c7f7','#3163a2'],fur:['#ffffff','#dbe9f4','#8297b6']
}
export const icon=(id:string)=>`<svg class="icon ${id}" viewBox="0 0 64 64" aria-hidden="true"><use href="#i-${id}"/></svg>`
export function initIcons(){
  for(const [i,name] of ['marin','bryn','lars'].entries())paths[name]=portrait(i)
  const defs=Object.entries(gradients).map(([name,colors])=>`<linearGradient id="${name}" x1="0" x2="0.3" y1="0" y2="1">
    ${colors.map((c,i)=>`<stop offset="${i/2}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')
  document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs}
    ${Object.entries(paths).map(([name,content])=>`<symbol id="i-${name}" viewBox="0 0 64 64">${content}</symbol>`).join('')}</defs></svg>`)
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon!)))
}

import { useState } from 'react'
import type { ShopItem } from '../content/types'
import { SHOP, WORLDS } from '../content'
import { BADGES, buy } from '../lib/game'
import { sfx, speak } from '../lib/audio'
import { certificate, saveFile } from '../lib/files'
import { fmtDate } from '../lib/time'
import { saveProfile, t, useProfile } from '../lib/store'
import { Amna, Castle, SceneBg } from '../ui/Art'
import { Page } from './Lists'
import type { Go } from '../App'

const TABS = [['outfit', '👗', 'Pakaian', 'Clothes'], ['pet', '🐱', 'Haiwan', 'Pets'], ['room', '🛏️', 'Bilik', 'Room'], ['garden', '🌷', 'Taman', 'Garden'], ['castle', '🏰', 'Istana', 'Castle']] as const
export function Room({ go }: { go: Go }) {
  const p = useProfile()!, [tab, setTab] = useState<(typeof TABS)[number][0]>('outfit'), [ask, setAsk] = useState<ShopItem | null>(null), [fed, setFed] = useState(0)
  const has = (i: ShopItem) => p.owned.includes(i.id), items = SHOP.filter((i) => i.kind === tab || (tab === 'outfit' && i.kind === 'hat')), pet = SHOP.find((s) => s.id === p.pet)
  const using = (i: ShopItem) => p.outfit === i.id || p.hat === i.id || p.pet === i.id
  const tap = (i: ShopItem) => {
    sfx('tap')
    if (!has(i)) return setAsk(i)
    if (i.kind === 'outfit') saveProfile({ ...p, outfit: i.id }); if (i.kind === 'hat') saveProfile({ ...p, hat: i.id }); if (i.kind === 'pet') saveProfile({ ...p, pet: p.pet === i.id ? '' : i.id })
  }
  const place = tab === 'garden' ? 'garden' : tab === 'castle' ? 'castle' : 'room'
  return (
    <Page title={`${t('Dunia', "World of")} ${p.name}`} back={() => go({ s: 'home' })} icon={<span className="b3 pointer-events-none !min-h-[48px]" data-stars={p.stars}>⭐ {p.stars}</span>}>
      <div className="relative mx-auto aspect-[16/10] w-full max-w-[760px] overflow-hidden rounded-[32px] border-[6px] border-white shadow-xl" style={{ containerType: 'inline-size' }}>
        {place === 'castle' ? <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-[#bfe3ff] to-[#ffd3e4] px-[14%]"><Castle parts={[0, 1, 2, 3].map((k) => p.owned.includes(SHOP.find((s) => s.kind === 'castle' && s.part === k)!.id))} /></div> : <>
          <SceneBg bg={place === 'garden' ? 'taman' : 'bilik'} />
          {SHOP.filter((i) => i.kind === place && has(i)).map((i) => <span key={i.id} className="absolute -translate-x-1/2 -translate-y-1/2 leading-none" style={{ left: `${i.pos![0]}%`, top: `${i.pos![1]}%`, fontSize: '10cqw' }}>{i.e}</span>)}
          <div className="absolute bottom-[2%] left-1/2 w-[27%] -translate-x-1/2"><Amna outfit={p.outfit} hat={p.hat} tudung={p.tudung} size={0} /></div></>}
        {pet && place !== 'castle' && <button type="button" aria-label={`Belai ${pet.name}`} className="absolute bottom-[6%] left-[66%] leading-none" style={{ fontSize: '12cqw' }} onClick={() => { setFed(fed + 1); sfx('pop') }}><span key={fed} className="block animate-pop">{pet.e}</span>{fed > 0 && <span key={`h${fed}`} className="absolute -top-[40%] left-[30%] animate-pop text-[7cqw]">💕</span>}</button>}
      </div>
      <div className="flex flex-wrap justify-center gap-2" role="tablist">{TABS.map(([id, e, a, b]) => <button key={id} type="button" role="tab" aria-selected={tab === id} data-tab={id} className={`b3 !px-4 ${tab === id ? 'sun' : ''}`} onClick={() => { setTab(id); setAsk(null) }}><span className="text-2xl">{e}</span>{t(a, b)}</button>)}</div>
      {tab === 'outfit' && <div className="text-center"><button type="button" className="b3" onClick={() => saveProfile({ ...p, tudung: !p.tudung })}>{p.tudung ? t('🎀 Tukar kepada rambut', '🎀 Change to hair') : t('🧕 Tukar kepada tudung', '🧕 Change to tudung')}</button></div>}
      {ask && <div className="panel mx-auto max-w-[520px] animate-pop space-y-3 p-5 text-center" role="dialog" aria-label={ask.name}><p className="text-6xl">{ask.e || (ask.kind === 'castle' ? '🏰' : '👗')}</p><p className="display text-2xl">{ask.name}: {ask.cost} ⭐</p>{p.stars < ask.cost ? <><p className="text-lg">{t('Perlu', 'You need')} {ask.cost - p.stars} ⭐ {t('lagi. Jom main!', 'more. Let’s play!')}</p><button type="button" className="b3" onClick={() => setAsk(null)}>OK</button></> : <div className="flex justify-center gap-3"><button type="button" data-buy className="b3 leaf" onClick={() => { let n = buy(p, ask.id, ask.cost); if (n) { if (ask.kind === 'outfit') n = { ...n, outfit: ask.id }; if (ask.kind === 'hat') n = { ...n, hat: ask.id }; if (ask.kind === 'pet') n = { ...n, pet: ask.id }; saveProfile(n); sfx('win'); speak('Cantiknya pilihan Amna!'.replace('Amna', p.name)) } setAsk(null) }}>{t('Ya, tukar bintang', 'Yes, use my stars')}</button><button type="button" className="b3" onClick={() => setAsk(null)}>{t('Tidak', 'No')}</button></div>}</div>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map((i) => <button key={i.id} type="button" data-item-id={i.id} className="b3 h-full flex-col !rounded-[26px] !p-3" aria-pressed={using(i)} style={using(i) ? ({ '--c': '#c9f5dd', '--d': '#5cc191' } as React.CSSProperties) : undefined} onClick={() => tap(i)}>{i.c ? <span className="h-14 w-14 rounded-2xl border-4 border-white shadow" style={{ background: `linear-gradient(135deg, ${i.c[0]} 50%, ${i.c[1]} 50%)` }} /> : <span className="text-5xl">{i.e || (i.kind === 'castle' ? ['🚪', '🗼', '🚩', '🌈'][i.part!] : '🚫')}</span>}<span>{i.name}</span><span className="text-base">{using(i) ? t('✓ Dipakai', '✓ In use') : has(i) ? t('✓ Milik saya', '✓ Mine') : `⭐ ${i.cost}`}</span></button>)}</div>
    </Page>
  )
}
export function Awards({ go }: { go: Go }) {
  const p = useProfile()!, [note, setNote] = useState('')
  const save = async (title: string, date: number) => { const r = await saveFile(await certificate(p.name, title, fmtDate(date)), `sijil-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`); setNote(r === 'ok' ? 'Sijil disimpan.' : r === 'gagal' ? 'Sijil tidak dapat disimpan pada peranti ini.' : '') }
  return (
    <Page title={t('Pencapaian Saya', 'My Achievements')} back={() => go({ s: 'home' })} icon={<span className="text-5xl">🏅</span>}>
      <section><h2 className="mb-3 text-2xl">{t('Lencana', 'Badges')}</h2><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{BADGES.map((b) => { const g = b.got(p); return <div key={b.id} className="panel p-4 text-center"><p className={`text-6xl leading-[1.3] ${g ? '' : 'opacity-25 grayscale'}`}>{b.e}</p><p className="display text-lg">{b.name}</p><p className="text-base">{g ? t('✓ Berjaya!', '✓ Done!') : b.how}</p></div> })}</div></section>
      <section><h2 className="mb-3 text-2xl">🏆 {t('Trofi dunia', 'World trophies')}</h2><div className="panel flex flex-wrap justify-around gap-3 p-4">{WORLDS.map((w) => <div key={w.id} className={`text-center ${p.trophies.includes(w.id) ? '' : 'opacity-35 grayscale'}`}><span className="text-5xl">{w.icon}</span><p className="text-sm font-bold">{w.name}</p></div>)}</div></section>
      <section><h2 className="mb-3 text-2xl">🎁 {t('Pelekat harian', 'Daily stickers')}</h2><div className="panel min-h-20 p-4 text-5xl">{p.stickers.length ? p.stickers.join(' ') : <p className="text-lg">{t('Siapkan cabaran harian untuk dapat pelekat.', 'Finish the daily challenge to get a sticker.')}</p>}</div></section>
      <section><h2 className="mb-3 text-2xl">📜 {t('Sijil', 'Certificates')}</h2>{note && <p role="status" className="mb-2 font-bold">{note}</p>}{p.certs.length ? <div className="grid gap-3 sm:grid-cols-2">{[...p.certs].reverse().map((c) => <button key={c.id} type="button" data-cert className="b3 !justify-start !rounded-[24px] !text-left" onClick={() => save(c.title, c.date)}><span className="text-4xl">📜</span><span className="flex-1">{c.title}<span className="block text-sm font-normal">{fmtDate(c.date)}</span></span>⬇️</button>)}</div> : <p className="panel p-4 text-lg">{t('Sijil diberi apabila cabaran harian, dunia atau tahap disiapkan.', 'You get one for a daily challenge, a world or a new level.')}</p>}</section>
      <section><h2 className="mb-3 text-2xl">🖼️ {t('Galeri lukisan', 'My gallery')}</h2>{p.gallery.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[...p.gallery].reverse().map((g, i) => <img key={i} src={g} alt={`Lukisan ${i + 1}`} className="w-full rounded-2xl border-4 border-white bg-white shadow" />)}</div> : <button type="button" className="b3" onClick={() => go({ s: 'module', id: 'sk' })}>🎨 {t('Jom melukis!', "Let's draw!")}</button>}</section>
    </Page>
  )
}

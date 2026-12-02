// Invitar a la sala: QR para los que están al lado y accesos para mandar el link por chat.
import qrcode from 'qrcode-generator';
import { useMemo } from 'react';
import { app } from '../app/controller';
import { Sheet } from './ui';

export function QR({ text, s = 140 }: { text: string; s?: number }) {
  const cells = useMemo(() => {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(); const out: string[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) out.push(`M${c} ${r}h1v1h-1z`);
    return { n, d: out.join('') };
  }, [text]);
  const m = 2;
  return (
    <svg className="qr" width={s} height={s} viewBox={`${-m} ${-m} ${cells.n + 2 * m} ${cells.n + 2 * m}`} role="img" aria-label="Código QR con el link de la sala" shapeRendering="crispEdges">
      <rect x={-m} y={-m} width={cells.n + 2 * m} height={cells.n + 2 * m} fill="#eaf6f4" />
      <path d={cells.d} fill="#071a24" />
    </svg>
  );
}

const ICONS = {
  share: 'M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6',
  wa: 'M4 20l1.3-4A8 8 0 1 1 8 19z',
  tg: 'M21 4L3 11l6 2 2 6 3-4 5 4z',
  dc: 'M7 7c3-1 7-1 10 0l2 9c-2 2-4 2-5 2l-1-2h-2l-1 2c-1 0-3 0-5-2zM9.5 12h.01M14.5 12h.01',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
};
function Icon({ d }: { d: string }) {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
}

async function copy(text: string, ok: string) {
  try { await navigator.clipboard.writeText(text); app.toast(ok); } catch { app.toast(text, 6000); }
}

export function InviteSheet({ code, open, onClose }: { code: string; open: boolean; onClose: () => void }) {
  const link = app.inviteLink(code);
  const msg = `¡Sumate a la juntada! Sala ${code}: ${link}`;
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const share = async () => {
    try { await navigator.share({ title: 'Juntada', text: `¡Sumate a la juntada! Sala ${code}`, url: link }); } catch { /* lo cerró */ }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Sumá gente">
      <div className="invite-top">
        <QR text={link} s={148} />
        <div>
          <p className="sub">Los que están al lado escanean el QR con la cámara. Al resto, mandales el link.</p>
          <p className="invite-code">{code}</p>
        </div>
      </div>
      {canShare && <button className="btn" onClick={share}><Icon d={ICONS.share} />Compartir con…</button>}
      <div className="share-row">
        <a className="share-app" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener"><span style={{ background: '#25d366', color: '#05301a' }}><Icon d={ICONS.wa} /></span>WhatsApp</a>
        <a className="share-app" href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(`¡Sumate a la juntada! Sala ${code}`)}`} target="_blank" rel="noopener"><span style={{ background: '#2aabee', color: '#fff' }}><Icon d={ICONS.tg} /></span>Telegram</a>
        <button className="share-app" onClick={() => copy(msg, 'Invitación copiada: pegala en Discord')}><span style={{ background: '#5865f2', color: '#fff' }}><Icon d={ICONS.dc} /></span>Discord</button>
        <button className="share-app" onClick={() => copy(link, 'Link copiado')}><span style={{ background: 'var(--panel2)', color: 'var(--ink)' }}><Icon d={ICONS.link} /></span>Copiar link</button>
      </div>
      <p className="hint">{canShare ? '"Compartir con…" abre el menú del celu: ahí aparecen todas tus apps.' : 'Discord no deja mandar mensajes armados: copiamos la invitación para que la pegues.'}</p>
    </Sheet>
  );
}

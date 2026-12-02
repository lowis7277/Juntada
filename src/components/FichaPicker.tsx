// Elegir tu ficha: color y dibujito, o un dibujo tuyo hecho a mano.
import { useState } from 'react';
import { app } from '../app/controller';
import { colorOf, glyphOf, LOOK_COLORS, LOOK_GLYPHS, makeLook } from '../lib/looks';
import { DrawPad } from './DrawPad';
import { Ficha, Sheet } from './ui';

export function FichaPicker({ look, pic, open, onClose, taken = [] }: { look: number; pic: string | null; open: boolean; onClose: () => void; taken?: number[] }) {
  const [drawing, setDrawing] = useState(false);
  const c = colorOf(look); const g = glyphOf(look);
  const usedColors = new Set(taken.map(colorOf));
  const close = () => { setDrawing(false); onClose(); };
  return (
    <Sheet open={open} onClose={close} title={drawing ? 'Dibujá tu ficha' : 'Tu ficha'}>
      {drawing ? (
        <DrawPad bg={LOOK_COLORS[c]} initial={pic} onCancel={() => setDrawing(false)} onSave={(p) => { app.setPic(p); setDrawing(false); }} />
      ) : (
        <>
          <div className="picker-prev">
            <Ficha look={look} s={84} />
            <div>
              <p className="sub">Así te ven los demás en todos los juegos.</p>
              <div className="pic-actions">
                <button className="btn small" onClick={() => setDrawing(true)}>✏️ {pic ? 'Editar mi dibujo' : 'Dibujar mi ficha'}</button>
                {pic && <button className="btn ghost small" onClick={() => app.setPic(null)}>Quitar el dibujo</button>}
              </div>
            </div>
          </div>
          <p className="eyebrow">Color{pic ? ' (el borde de tu dibujo)' : ''}</p>
          <div className="swatches">
            {LOOK_COLORS.map((col, i) => (
              <button key={col} className={`swatch ${i === c ? 'on' : ''}`} style={{ background: col }} disabled={usedColors.has(i) && i !== c}
                aria-label={`Color ${i + 1}${usedColors.has(i) && i !== c ? ', lo tiene otro' : ''}`} aria-pressed={i === c} onClick={() => app.setLook(makeLook(i, g))} />
            ))}
          </div>
          {!pic && (
            <>
              <p className="eyebrow">Dibujito</p>
              <div className="glyphs">
                {LOOK_GLYPHS.map((gl, i) => (
                  <button key={gl.id} className={`glyph ${i === g ? 'on' : ''}`} aria-label={gl.name} aria-pressed={i === g} onClick={() => app.setLook(makeLook(c, i))}>
                    <Ficha look={makeLook(c, i)} s={44} noPic />
                  </button>
                ))}
              </div>
            </>
          )}
          <button className="btn" style={{ marginTop: 16 }} onClick={close}>Listo</button>
        </>
      )}
    </Sheet>
  );
}

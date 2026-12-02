// Elegir tu ficha: color y dibujo.
import { app } from '../app/controller';
import { colorOf, glyphOf, LOOK_COLORS, LOOK_GLYPHS, makeLook } from '../lib/looks';
import { Ficha, Sheet } from './ui';

export function FichaPicker({ look, open, onClose, taken = [] }: { look: number; open: boolean; onClose: () => void; taken?: number[] }) {
  const c = colorOf(look); const g = glyphOf(look);
  const usedColors = new Set(taken.map(colorOf));
  return (
    <Sheet open={open} onClose={onClose} title="Tu ficha">
      <div className="picker-prev"><Ficha look={look} s={84} /><p className="sub">Así te ven los demás en todos los juegos.</p></div>
      <p className="eyebrow">Color</p>
      <div className="swatches">
        {LOOK_COLORS.map((col, i) => (
          <button key={col} className={`swatch ${i === c ? 'on' : ''}`} style={{ background: col }} disabled={usedColors.has(i) && i !== c}
            aria-label={`Color ${i + 1}${usedColors.has(i) && i !== c ? ', lo tiene otro' : ''}`} aria-pressed={i === c} onClick={() => app.setLook(makeLook(i, g))} />
        ))}
      </div>
      <p className="eyebrow">Dibujo</p>
      <div className="glyphs">
        {LOOK_GLYPHS.map((gl, i) => (
          <button key={gl.id} className={`glyph ${i === g ? 'on' : ''}`} aria-label={gl.name} aria-pressed={i === g} onClick={() => app.setLook(makeLook(c, i))}>
            <Ficha look={makeLook(c, i)} s={44} />
          </button>
        ))}
      </div>
      <button className="btn" style={{ marginTop: 16 }} onClick={onClose}>Listo</button>
    </Sheet>
  );
}

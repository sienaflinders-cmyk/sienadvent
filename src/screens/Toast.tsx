// Little forest-green message under the header (Main.dc.html).
export default function Toast({ text }: { text: string }) {
  return (
    <div className="toast" role="status" style={{ position: 'absolute', left: 16, right: 72, top: 78, background: '#53665A', color: '#FFFDF8', borderRadius: 14, padding: '12px 14px', fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{text}</div>
  );
}

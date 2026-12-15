/** Panel de fotos que se ve a la derecha en pantallas anchas. */
export function PanelCelebracion({ nombreCeremonia }) {
  return (
    <aside className="sigic-pase-visual" aria-label="Celebración de graduados">
      {[3, 1, 2, 4].map((numero, indice) => (
        <img key={numero} className="sigic-pase-foto" style={{ animationDelay: `${indice * 7}s` }} src={`https://ibeltran.com.ar/img/slider/${numero}.jpg`} alt="" aria-hidden="true" loading="lazy" referrerPolicy="no-referrer" />
      ))}
      <div className="sigic-pase-visual-marca"><img src="/logo-oficial.png" alt="SiGIC" /><span>INSTITUTO TECNOLÓGICO BELTRÁN</span></div>
      <div className="sigic-pase-visual-texto">
        <span>UN NUEVO COMIENZO</span>
        <h2>Todo tu esfuerzo.<br />Un momento<br />para celebrar.</h2>
        <p>El próximo capítulo empieza con vos.</p>
        <div>{nombreCeremonia}</div>
      </div>
    </aside>
  )
}

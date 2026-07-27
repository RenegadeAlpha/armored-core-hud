const WEAPONS = [
  { slot: 'R-ARM', name: 'DF-GA-08 HU-BEN', ammo: '∞', heat: 42, type: 'GATLING' },
  { slot: 'L-ARM', name: 'VP-66LH', ammo: '180', heat: 18, type: 'LASER' },
  { slot: 'R-BACK', name: 'SONGBIRDS', ammo: '8', heat: 0, type: 'GRENADE' },
  { slot: 'L-BACK', name: 'VVC-700LD', ammo: '32', heat: 55, type: 'LASER' },
]

export function WeaponPanel() {
  return (
    <section className="panel weapon-panel" aria-label="Weapon systems">
      <header className="panel-head">
        <h2>WEAPON SYSTEMS</h2>
        <span className="panel-tag">BAY SYNC OK</span>
      </header>
      <ul className="weapon-list">
        {WEAPONS.map((w) => (
          <li key={w.slot} className="weapon-row">
            <div className="weapon-slot">{w.slot}</div>
            <div className="weapon-meta">
              <strong>{w.name}</strong>
              <span>{w.type}</span>
            </div>
            <div className="weapon-ammo">
              <em>AMMO</em>
              <span>{w.ammo}</span>
            </div>
            <div className="weapon-heat">
              <div className="mini-bar">
                <i style={{ width: `${w.heat}%` }} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

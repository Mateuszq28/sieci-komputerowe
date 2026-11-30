import React from 'react';

// Zwijana podpowiedź diagnostyczna pod krokiem: <Step debug="rip">.
const IPB = 'show ip interface brief';

const PC = {
  where: 'Na komputerze (wiersz poleceń)',
  cmds: [
    ['ipconfig', 'adres, maska i brama na właściwej (dolnej) karcie'],
    ['ping ADRES', 'najpierw najbliższe urządzenie, potem dalsze'],
  ],
};

const dev = (cmds, extra) => ({device: true, where: 'Na urządzeniu (tryb #)', cmds, extra});

const PRESETS = {
  pc: [PC],
  com: [dev([
    [IPB, 'czy konsola odpowiada i jakie interfejsy ma urządzenie'],
    ['show running-config', 'czy nie została konfiguracja poprzedniej grupy'],
  ], 'Pusty ekran w PuTTY? Naciśnij Enter, sprawdź numer COM i prędkość 9600.')],
  basic: [dev([
    [IPB, 'stan interfejsów (adresu może jeszcze nie być)'],
    ['show running-config', 'hostname, baner, hasła, linie console i vty'],
  ])],
  if: [dev([
    [IPB, 'przy używanych interfejsach: właściwy adres oraz up / up'],
    ['show ip route', 'sieci podłączone do routera mają literę C'],
  ], 'administratively down: brakuje no shutdown. down / down: sprawdź kabel i drugi koniec łącza.'), PC],
  mgmt: [dev([
    [IPB, 'Vlan1: właściwy adres oraz up / up'],
    ['show vlan brief', 'do VLAN 1 należy port z podłączonym komputerem'],
  ]), PC],
  ssh: [dev([
    [IPB, 'adres zarządzania oraz up / up'],
    ['show ip ssh', 'SSH Enabled, wersja 2.0'],
    ['show running-config | section line vty', 'login local i transport input'],
  ]), PC],
  vlan: [dev([
    [IPB, 'porty z podłączonymi urządzeniami: up / up'],
    ['show vlan brief', 'VLAN 10 i 20 istnieją i mają właściwe porty'],
  ]), PC],
  svi: [dev([
    [IPB, 'Vlan10 i Vlan20: właściwe adresy oraz up / up'],
    ['show vlan brief', 'VLAN-y i przypisane porty'],
    ['show ip route', 'obie sieci z literą C'],
  ]), PC],
  static: [dev([
    [IPB, 'adresy oraz up / up'],
    ['show ip route', 'C to sieci podłączone, S to wpisane trasy statyczne'],
    ['show running-config | include ip route', 'literówki w sieci, masce i adresie next-hop'],
  ], 'Trasa musi istnieć w obie strony: na R1 i na R2.'), PC],
  rip: [dev([
    [IPB, 'adresy oraz up / up'],
    ['show ip protocols', 'version 2, wpisane sieci, sąsiedzi w Routing Information Sources'],
    ['show ip route', 'trasy R pojawiają się po dodaniu dalszych sieci'],
    ['debug ip rip', 'wysyłane i odbierane aktualizacje (co około 30 s)'],
    ['undebug all', 'WYŁĄCZ debug po obejrzeniu'],
  ]), PC],
  ripsw: [dev([
    [IPB, 'Gi0/0/1: adres 172.16.0.… oraz up / up (po shutdown, przed nowym adresem: administratively down)'],
    ['show ip protocols', 'sieć 172.16.0.0 i sąsiedzi po jej skonfigurowaniu'],
    ['show ip route', 'trasy R do sieci innych routerów'],
    ['debug ip rip', 'wysyłane i odbierane aktualizacje'],
    ['undebug all', 'WYŁĄCZ debug po obejrzeniu'],
  ]), PC],
  ospf: [dev([
    [IPB, 'adresy oraz up / up'],
    ['show ip ospf neighbor', 'sąsiad na łączu w stanie FULL'],
    ['show ip protocols', 'ogłaszane sieci i redystrybucja'],
    ['show ip route', 'trasy O oraz O E2'],
  ]), PC],
  ospfsw: [dev([
    [IPB, 'Gi0/0/1: adres 172.16.0.… oraz up / up (po shutdown, przed nowym adresem: administratively down)'],
    ['show ip ospf neighbor', 'sąsiedzi na wspólnym segmencie; stan FULL lub 2WAY jest prawidłowy'],
    ['show ip route', 'trasy O E2 do sieci innych grup'],
  ]), PC],
};

export default function DebugBug({preset}) {
  const blocks = PRESETS[preset];
  if (!blocks) return null;
  return (
    <details className="no-print" style={{marginTop: '16px', color: '#111827'}}>
      <summary style={{cursor: 'pointer', fontWeight: 600}}>🐞 Sprawdź (debug)</summary>
      {blocks.map((b) => (
        <div key={b.where} style={{marginTop: '8px'}}>
          {b.device && (
            <p>
              Na routerze i przełączniku <strong>nie ma <code>ipconfig</code></strong>. Zamiast niego wpisz{' '}
              <code>{IPB}</code> (pełny, długi opis daje <code>show ip interface</code>).{' '}
              <strong>Wpisz i obejrzyj wynik, zanim rozłączysz się z COM.</strong>
            </p>
          )}
          <strong>{b.where}</strong>
          <ul>
            {b.cmds.map(([c, what]) => (
              <li key={c}><code>{c}</code>: {what}</li>
            ))}
          </ul>
          {b.device && <p>W trybie <code>(config)#</code> dopisz przed <code>show</code> słowo <code>do</code> albo najpierw wpisz <code>end</code>.</p>}
          {b.extra && <p>{b.extra}</p>}
        </div>
      ))}
    </details>
  );
}

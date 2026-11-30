---
sidebar_position: 9
title: "Ćwiczenie 9: Routing dynamiczny — RIP"
---

<!--- import bibliotek -->

import TopologyBuilder from '@site/src/components/TopologyBuilder';
import StepByStep from '@site/src/components/StepByStep';
import Step from '@site/src/components/Step';
import CodeBlock from '@site/src/components/CodeBlock';
import CodeBlank from '@site/src/components/CodeBlank';
import SharedValue from '@site/src/components/SharedValue';
import OpenQuestion from '@site/src/components/OpenQuestion';
import Checklist from '@site/src/components/Checklist';
import EditableTable from '@site/src/components/EditableTable';
import SprawozdanieHeader from '@site/src/components/SprawozdanieHeader';
import ScreenshotPaste from '@site/src/components/ScreenshotPaste';
import RingSharedValue from '@site/src/components/RingSharedValue';
import ProjectSaveLoad from '@site/src/components/ProjectSaveLoad';

# Ćwiczenie 9: Routing dynamiczny — RIP

_Część II — Zajęcia praktyczne_

<SprawozdanieHeader
  exerciseTitle="Ćwiczenie 9: Routing dynamiczny — RIP"
  storageKey="cwiczenie-9"
/>

<ProjectSaveLoad
  title="Zapisz / wczytaj postęp projektu"
  fileNamePrefix="cwiczenie-9"
  storageKeys={['cwiczenie-9','rip-grupy-segment', 'rip-switch-segment', 'rip-checklist-loopback', 'rip', 'rip-ping-testy-2', 'rip-ping-testy-1']}
  sharedPrefix="cw9_"
/>

## I. Wprowadzenie

<div className="justify">
**RIP (Routing Information Protocol)** to jeden z najstarszych protokołów routingu dynamicznego. Router automatycznie wymienia z sąsiadami informacje o dostępnych sieciach, zamiast administratora ręcznie wpisującego każdą trasę statyczną (`ip route`) osobno. **RIP** należy do rodziny protokołów wektora odległości (distance-vector), czyli router nie zna pełnej topologii sieci, a wie tylko, "w którą stronę" (przez jaki sąsiedni interfejs) i "jak daleko" (ile skoków) znajduje się dana sieć docelowa, ufając informacji przekazanej przez sąsiedni router [^RFC1058].

**Metryką RIP** jest wyłącznie liczba skoków (hop count) jako liczba routerów po drodze do sieci docelowej, niezależnie od przepustowości czy opóźnienia łączy. Maksymalna dopuszczalna wartość to 15 skoków; sieć oddaloną o 16 skoków RIP traktuje jako nieosiągalną (infinity). Jest to podstawowe ograniczenie tych protokołów, wykluczające RIP z użycia w bardzo dużych sieciach [^RFC1058].

RIP działa na zasadzie "plotki", czyli co 30 sekund każdy router wysyła sąsiadom całą swoją tablicę routingu (a nie tylko zmiany), a ci sąsiedzi bezkrytycznie dodają 1 do otrzymanej metryki i ewentualnie aktualizują własną tablicę, jeśli otrzymana trasa jest tańsza niż dotychczasowa. Leżący u podstaw algorytm to zmodyfikowany **algorytm Bellmana-Forda** [^kurose][^RFC1058].

Informacja zwrotna dla RIP zbiega się wolno (do 30 sekund między aktualizacjami, a pełna stabilizacja po awarii łącza może zająć kilka minut) i jest podatny na pętle routingu, jeśli informacja o awarii nie rozejdzie się wystarczająco szybko. Klasyczny problem "zliczania do nieskończoności" (counting to infinity), gdy dwa routery przez pewien czas wzajemnie "przebijają" swoją (już nieaktualną) metrykę do martwej sieci. RIP łagodzi ten problem mechanizmami split horizon (nie odsyłaj informacji o trasie w tę samą stronę, z której ją otrzymałeś) i poison reverse (rozgłoś tę trasę z powrotem, ale z metryką 16 = nieskończoność) [^kurose][^RFC1058].
</div>

## II. Zadania do wykonania

<TopologyBuilder
title="Topologia"
storageKey="rip-grupy-segment"
xShared="grupa_x"
topology={{
    vlan: { show: false },
    groups: [
      { node: { icon: '🖥️', label: 'K1' }, fields: [
        { key: 'k1_ip', label: 'adres IP', placeholder: (x) => `192.168.${x}.10/24`, type: 'cidr', expectedPrefix: 24, shared: 'k1_ip' },
      ]},
      { node: { icon: '🌐', label: 'R1' }, fields: [
        { key: 'r1_k1', label: 'do K1 - Gi0/0/0', placeholder: (x) => `192.168.${x}.1/24`, type: 'cidr', expectedPrefix: 24, deriveShared: { ip: 'k1-r1_ip', mask: 'k1-r1_mask', network: 'k1-r1_net', wildcard: 'k1-r1_wild'} },
        { key: 'r1_r2', thirdOctet: (x) => x + 10, label: 'do R2 - Gi0/0/1', placeholder: (x) => `192.168.${Number(x) + 10}.1/30`, type: 'cidr', expectedPrefix: 30, deriveShared: { ip: 'r1-r2_ip', mask: 'r1-r2_mask', network: 'r1-r2_net', wildcard: 'r1-r2_wild'} },
        { key: 'r1_lo', thirdOctet: (x) => x + 30, label: 'Loopback1', placeholder: (x) => `192.168.${Number(x) + 30}.1/24`, type: 'cidr', expectedPrefix: 24, deriveShared: { ip: 'r1-loop_ip', mask: 'r1-loop_mask', network: 'r1-loop_net'} },
      ]},
      { node: { icon: '🌐', label: 'R2' }, fields: [
        { key: 'r2_k2', thirdOctet: (x) => x + 20, label: 'do K2 - Gi0/0/0', placeholder: (x) => `192.168.${Number(x) + 20}.1/24`, type: 'cidr', expectedPrefix: 24, deriveShared: { ip: 'k2-r2_ip', mask: 'k2-r2_mask', network: 'k2-r2_net', wildcard: 'k2-r2_wild'} },
        { key: 'r2_r1', thirdOctet: (x) => x + 10, label: 'do R1 - Gi0/0/1', placeholder: (x) => `192.168.${Number(x) + 10}.2/30`, type: 'cidr', expectedPrefix: 30, deriveShared: { ip: 'r2-r1_ip', mask: 'r2-r1_mask', network: 'r2-r1_net', wildcard: 'r2-r1_wild'} },
        { key: 'r2_lo', thirdOctet: (x) => x + 40, label: 'Loopback1', placeholder: (x) => `192.168.${Number(x) + 40}.1/24`, type: 'cidr', expectedPrefix: 24, deriveShared: { ip: 'r2-loop_ip', mask: 'r2-loop_mask', network: 'r2-loop_net'} },
      ]},
      { node: { icon: '🖥️', label: 'K2' }, fields: [
        { key: 'k2_ip', thirdOctet: (x) => x + 20, label: 'adres IP', placeholder: (x) => `192.168.${Number(x) + 20}.10/24`, type: 'cidr', expectedPrefix: 24, shared: 'k2_ip' },
      ]},
    ],
  }}
/>

:::tip Zanim zaczniesz wpisywać
Polecenia konfiguracyjne działają w trybie `(config)#`, a `show` i `ping` w trybie `#`. Jeśli widzisz `>`, wpisz `enable`. Z konfiguracji do trybu `#` wracasz poleceniem `end`.
:::

<StepByStep>
<Step title="Połączenie do urządzeń" debug="com">
Wykorzystaj kabel konsolowy wykonując połączenie: port konsolowy -> patchpanel w szafie Rack, z gniazda naściennego -> portu USB 3.0 przy pomocy kabla konsolowego. Następnie uruchom aplikacje **PuTTY** i połącz się z wybranym urządzeniem.
</Step>

<Step title="Konfiguracja adresacji interfejsów i Loopback" debug="if">

Zaadresuj interfejsy routerów zgodnie z topologią powyżej.

<CodeBlock lines={[
'Router> enable',
'Router# configure terminal',
'Router(config)# hostname R1-X',
<>R1-X(config)# interface GigabitEthernet0/0/0</>,
<>R1-X(config-if)# ip address <SharedValue shared="k1-r1_ip" fallback="adres R1" /> <SharedValue shared="k1-r1_mask" fallback="maska R1" /></>,
'R1-X(config-if)# no shutdown',
'R1-X(config-if)# exit',
]} />

Powtórz analogicznie dla pozostałych interfejsów R1 oraz R2, zgodnie z rozkładem portów zawartej w topologii.

**Konfiguracja - interfejsu Loopback 1**:

<CodeBlock lines={[
'R1-X(config)# interface loopback 1',
<>R1-X(config-if)# ip address <SharedValue shared="r1-loop_ip" fallback="adres LoopBack1" /> <SharedValue shared="r1-loop_mask" fallback="maska LoopBack1" /></>,
'R1-X(config-if)# no shutdown',
'R1-X(config-if)# exit',
'R1-X(config)# end',
]} />

Analogicznie na R2, z **innym** adresem loopback.

</Step>

<Step title="Weryfikacja Loopback przed dalszą konfiguracją" debug="if">

<Checklist
title="Sprawdź przed przejściem dalej"
storageKey="rip-checklist-loopback"
sections={[{
items: [
'show ip route — Loopback1 widoczny jako "directly connected"',
'ping do własnego adresu Loopback1 — 100% sukcesu',
'To samo powtórzone na R2',
],
}]}
/>

</Step>

<Step title="Podłączenie fizyczne i pierwszy test (przed RIP)" debug="if">

Podłącz patchkordy zgodnie z topologią, ustaw adresację, maskę `255.255.255.0` i bramę domyślną na K1/K2 (brama = najbliższy interfejs routera).

Z komputera K1 i K2 wykonaj kolejno `ping` na poniższe interfejsy (Tabela 1). Przed uruchomieniem RIP część pingów nie przejdzie i tak ma być:

<EditableTable
title="Tab. 1 Test łączności"
storageKey="rip-ping-testy-1"
columns={[
{ key: 'polecenie', label: 'Polecenie', readOnly: true },
{ key: 'wynik', label: 'Wynik dla K1' },
{ key: 'wynik2', label: 'Wynik dla K2' }
]}
allowAddRows={false}
allowRemoveRows={false}
initialRows={[
{ polecenie: <>ping <SharedValue shared="k1-r1_ip" fallback="adres R1" /></>, wynik: '', wynik2: '' },
{ polecenie: <>ping <SharedValue shared="r1-loop_ip" fallback="Loopback R1" /></>, wynik: '', wynik2: '' },
{ polecenie: <>ping <SharedValue shared="r2-loop_ip" fallback="Loopback R2" /></>, wynik: '', wynik2: '' },
{ polecenie: <>ping <SharedValue shared="k2-r2_ip" fallback="adres R2 od strony K2" /></>, wynik: '', wynik2: '' },
]}
/>
</Step>

<Step title="Uruchomienie RIP między R1 i R2" debug="rip">

RIP działa na poziomie całej klasowej sieci głównej danego adresu. W tym ćwiczeniu adresacja jest oparta na `192.168.x.x` (klasa C). Jedno polecenie `network` obejmie więc **tylko** jedną konkretną sieć, gdzie **każde łącze leży w OSOBNEJ sieci klasowej** (bo klasowa granica C to `/24`, a każdy odcinek ma inny trzeci oktet).

Na R1:
<CodeBlock lines={[
'R1-X# configure terminal',
'R1-X(config)# router rip',
'R1-X(config-router)# version 2',
'R1-X(config-router)# no auto-summary',
<>R1-X(config-router)# network <SharedValue shared="r1-r2_net" fallback="sieć R1-R2 (klasowa /24)" /></>,
'R1-X(config-router)# exit',
'R1-X(config)# end',
]} />

Na routerze R2 skonfiguruj to analogicznie.

Po tym kroku w `show ip route` **nie ma jeszcze tras `R`**: oba routery rozgłaszają tylko wspólne łącze, które i tak znają. To nie jest błąd.
</Step>

<Step title="Rozszerzenie RIP na sieci K1/K2 i Loopback" debug="rip">

Po poprzednim kroku RIP działa na łączu R1–R2, ale `K1` i `K2` **wciąż nie są osiągalne** — sieć do K1 (`192.168.x.0/24`) i sieć do K2 są osobnymi sieciami klasowymi C, więc RIP musi dostać osobne polecenie `network` dla każdej z nich.

Na R1 — dopisz sieć do K1 oraz sieć Loopback:

<CodeBlock lines={[
'R1-X# configure terminal',
'R1-X(config)# router rip',
<>R1-X(config-router)# network <SharedValue shared="k1-r1_net" fallback="sieć K1↔R1" /></>,
<>R1-X(config-router)# network <SharedValue shared="r1-loop_net" fallback="sieć Loopback R1" /></>,
'R1-X(config-router)# exit',
'R1-X(config)# end',
]} />

Analogicznie na routerze R2.
</Step>

<Step title="Weryfikacja konfiguracji RIP" debug="rip">
Zweryfikuj łączność pomiędzy elementami sieci (Tabela 2):

<EditableTable
title="Tab. 2 Test łączności"
storageKey="rip-ping-testy-2"
columns={[
{ key: 'polecenie', label: 'Polecenie', readOnly: true },
{ key: 'wynik', label: 'Wynik dla K1' },
{ key: 'wynik2', label: 'Wynik dla K2' }
]}
allowAddRows={false}
allowRemoveRows={false}
initialRows={[
{ polecenie: <>ping <SharedValue shared="k1-r1_ip" fallback="adres R1" /></>, wynik: '', wynik2: '' },
{ polecenie: <>ping <SharedValue shared="r1-loop_ip" fallback="Loopback R1" /></>, wynik: '', wynik2: '' },
{ polecenie: <>ping <SharedValue shared="r2-loop_ip" fallback="Loopback R2" /></>, wynik: '', wynik2: '' },
{ polecenie: <>ping <SharedValue shared="k2-r2_ip" fallback="adres R2 od strony K2" /></>, wynik: '', wynik2: '' },
]}
/>

<ScreenshotPaste label="Zrzut ekranu: show ip protocols" />
<ScreenshotPaste label="Zrzut ekranu: show ip route" />

`show ip protocols` pokazuje m.in. sekcję „Routing Information Sources” — to tu zobaczysz sąsiada RIP. Jeśli sąsiedztwo się nie nawiązuje, sprawdź, czy oba routery mają `version 2` i czy interfejs między nimi rzeczywiście należy do sieci łącza R1–R2: `192.168.(X+10).0/30`.

</Step>
</StepByStep>

<StepByStep>
<Step title="Przebudowa topologii - switch jako punkt centralny" debug="ripsw">

W tej fazie łączymy routery **wszystkich grup** w jedną sieć. **Każdy router (R1 i R2 każdej grupy) wpinamy jednym interfejsem do wspólnego switcha SW1**.

1. Odłącz patchkord bezpośredniego łącza **R1↔R2**.
2. Wyłącz ten interfejs i usuń odcinek z RIP:

<CodeBlock lines={[
'R1-X# configure terminal',
'R1-X(config)# interface GigabitEthernet0/0/1',
'R1-X(config-if)# shutdown',
'R1-X(config-if)# exit',
'R1-X(config)# router rip',
<>R1-X(config-router)# no network <SharedValue shared="r1-r2_net" fallback="sieć R1-R2 z Fazy I" /></>,
'R1-X(config-router)# exit',
'R1-X(config)# end',
]} />

Powtórz na R2 (na R2 w poleceniu `network` też jest sieć łącza R1–R2). Od tej chwili R1 i R2 tej samej grupy „widzą się" już **tylko przez switch**, a nie bezpośrednim kablem.

3. Wepnij patchkordem port `GigabitEthernet0/0/1` routera R1 i routera R2 do wspólnego switcha SW1.
</Step>

<Step title="Adresacja wspólnego segmentu na switchu" debug="ripsw">

Wszystkie routery leżą teraz w **jednej wspólnej podsieci** `172.16.0.0/24` (segment switcha). Każdy router dostaje w niej unikalny adres: R1 grupy X → `172.16.0.X/24`, R2 grupy X → `172.16.0.(100+X)/24`.

<TopologyBuilder
title="Wspólny segment na switchu - uplink Twoich routerów Gi0/0/1"
storageKey="rip-switch-segment"
xShared="grupa_x"
topology={{
    vlan: { show: false },
    groups: [
      { node: { icon: '🌐', label: 'R1' }, fields: [
        { key: 'r1_sw', thirdOctet: (x) => 0, label: 'uplink do switcha - Gi0/0/1', placeholder: (x) => `172.16.0.${x}/24`, type: 'cidr', expectedPrefix: 24, deriveShared: { ip: 'r1-sw_ip', mask: 'r1-sw_mask', network: 'r1-sw_net', wildcard: 'r1-sw_wild' } },
      ]},
      { node: { icon: '🔀', label: 'SW (wspólny switch)' }, fields: [] },
      { node: { icon: '🌐', label: 'R2' }, fields: [
        { key: 'r2_sw', thirdOctet: (x) => 0, label: 'uplink do switcha - Gi0/0/1', placeholder: (x) => `172.16.0.${Number(x) + 100}/24`, type: 'cidr', expectedPrefix: 24, deriveShared: { ip: 'r2-sw_ip', mask: 'r2-sw_mask', network: 'r2-sw_net', wildcard: 'r2-sw_wild' } },
      ]},
    ],
  }}
/>
</Step>

<Step title="Konfiguracja uplinku i RIP na wspólnym segmencie" debug="ripsw">

Zaadresuj interfejs do switcha i dodaj go do RIP. Sieci lokalne (K oraz Loopback) są już ogłaszane w RIP z Fazy I, więc teraz dochodzi tylko wspólny segment. **RIP nie używa maski wildcard** — w poleceniu `network` podajemy sam adres sieci.

Na R1:

<CodeBlock lines={[
'R1-X# configure terminal',
'R1-X(config)# interface GigabitEthernet0/0/1',
<>R1-X(config-if)# ip address <SharedValue shared="r1-sw_ip" fallback="adres R1 na switchu" /> <SharedValue shared="r1-sw_mask" fallback="maska /24" /></>,
'R1-X(config-if)# no shutdown',
'R1-X(config-if)# exit',
'R1-X(config)# router rip',
<>R1-X(config-router)# network <SharedValue shared="r1-sw_net" fallback="172.16.0.0" /></>,
'R1-X(config-router)# exit',
'R1-X(config)# end',
]} />

Na R2 (adres `172.16.0.(100+X)`):

<CodeBlock lines={[
'R2-X# configure terminal',
'R2-X(config)# interface GigabitEthernet0/0/1',
<>R2-X(config-if)# ip address <SharedValue shared="r2-sw_ip" fallback="adres R2 na switchu" /> <SharedValue shared="r2-sw_mask" fallback="maska /24" /></>,
'R2-X(config-if)# no shutdown',
'R2-X(config-if)# exit',
'R2-X(config)# router rip',
<>R2-X(config-router)# network <SharedValue shared="r2-sw_net" fallback="172.16.0.0" /></>,
'R2-X(config-router)# exit',
'R2-X(config)# end',
]} />

:::note
`version 2` i `no auto-summary` ustawiłeś już w Fazie I — dotyczą całego procesu RIP, więc nie trzeba ich powtarzać. Dzięki `no auto-summary` sieci z różnych klas (np. lokalne `192.168.x.0/24` i wspólny segment `172.16.0.0/24`) rozgłaszają się poprawnie.
:::
</Step>

<Step title="Weryfikacja końcowa i wnioski" debug="ripsw">
Zweryfikuj całą topologię. Skorzystaj z poniższych komend:

- `show ip protocols` - w sekcji „Routing Information Sources" widoczni sąsiedzi ze wszystkich stron (R2 Twojej grupy oraz routery pozostałych grup)
  <ScreenshotPaste label="Zrzut ekranu: show ip protocols" />

- `show ip route` - sieci Loopback i sieci komputerów wszystkich grup widoczne w tablicy (metryka RIP = liczba przeskoków)
  <ScreenshotPaste label="Zrzut ekranu: show ip route" />

- `ping` do Loopback dowolnej innej grupy
  <ScreenshotPaste label="Zrzut ekranu: ping" />

</Step>
</StepByStep>


:::danger Przywracanie domyślnej konfiguracji
**ZAWSZE** po zakończonej pracy pozostaw stanowisko z domyślnymi ustawieniami. Komendy czyszczące znajdziesz w [Złotym starcie](pathname:///zloty-start.html).
:::

[^RFC1058]: Hedrick, C. [RFC 1058](https://datatracker.ietf.org/doc/rfc1058/): Routing Information Protocol.

[^kurose]: J. F. Kurose, K. W. Ross, [Sieci komputerowe](https://www.google.com/search?q=%22Sieci+komputerowe%22+Kurose+Ross+Helion+wydanie+3), wyd. 7, Helion, Gliwice 2006.

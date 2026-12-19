// Zone definitions: look, music, length, difficulty and who waits at the end.
// Section letters A-E mark checkpoints within a zone.

export const ZONES = [
  {
    id: 'suburbs', name: 'SUNSET SUBURBS', tagline: 'A QUIET DRIVE HOME... ALMOST',
    song: 'suburbs', sectionLen: 1500,
    road: { asphalt: '#3a3346', asphaltHi: '#463e54', kerb: '#9a8fae', kerbDark: '#6a5f7e', dash: '#f4e6b0', near: '#b6abc8' },
    boss: ['skyhook'], heliFrom: 2, raiderFrom: 99,
  },
  {
    id: 'neon', name: 'DOWNTOWN NEON', tagline: 'THE SYNDICATE OWNS THE NIGHT',
    song: 'neon', sectionLen: 1800,
    road: { asphalt: '#241e34', asphaltHi: '#30283f', kerb: '#6a5a8a', kerbDark: '#3e3358', dash: '#ffe14a', near: '#8a7ab0' },
    boss: ['juggernaut'], heliFrom: 1, raiderFrom: 1,
  },
  {
    id: 'harbour', name: 'HARBOUR DOCKS', tagline: 'CONTAINERS, CRANES AND CARGO DROPS',
    song: 'harbour', sectionLen: 2000,
    road: { asphalt: '#3a3c44', asphaltHi: '#474a54', kerb: '#8a8e98', kerbDark: '#5a5e68', dash: '#F4B223', near: '#a8acb6' },
    boss: ['ripper'], heliFrom: 0, raiderFrom: 1,
  },
  {
    id: 'airport', name: 'AIRPORT PERIMETER', tagline: 'CLEARED FOR TAKEOFF',
    song: 'airport', sectionLen: 2200,
    road: { asphalt: '#4a4a55', asphaltHi: '#585866', kerb: '#c8c8d0', kerbDark: '#8a8a96', dash: '#ffffff', near: '#dcdce4' },
    boss: ['skyhook', 'juggernaut'], heliFrom: 0, raiderFrom: 0,
  },
  {
    id: 'storm', name: 'SYNDICATE HQ', tagline: 'END THE DREADLIGHT. TONIGHT.',
    song: 'storm', sectionLen: 2400,
    road: { asphalt: '#1e1b28', asphaltHi: '#2a2638', kerb: '#4a4460', kerbDark: '#2c283c', dash: '#c8102e', near: '#5e5878' },
    boss: ['ripper', 'skyhook', 'juggernaut'], heliFrom: 0, raiderFrom: 0, weather: 'storm',
  },
];

export const SECTIONS = 5;
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];
